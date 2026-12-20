import { Prisma } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { lagosDay, periodContaining } from '../../dates';
import { db } from '../../db';
import { HttpError } from '../../middleware/errors';
import { partnerView } from '../summary/aggregate';
import { summaryFor } from '../summary/service';

const inviteBody = z.object({ email: z.string().trim().toLowerCase().pipe(z.email()) });
const shareBody = z.object({ share: z.enum(['PERCENTAGES', 'TOTALS']) });
const compareQuery = z.object({
  period: z.enum(['month', 'year']).default('month'),
  date: z.iso.date().default(() => lagosDay(new Date())),
});

const notFound = () => new HttpError(404, 'NOT_FOUND', 'Partnership not found');
const person = { select: { id: true, name: true, email: true } };

export const partnerRoutes = Router();

partnerRoutes.post('/invite', async (req, res) => {
  const { email } = inviteBody.parse(req.body);
  const me = req.session.userId!;
  const addressee = await db.user.findUnique({ where: { email } });
  if (!addressee) throw new HttpError(404, 'NO_SUCH_USER', 'No user with that email');
  if (addressee.id === me) throw new HttpError(400, 'SELF_INVITE', 'You cannot invite yourself');

  const { id } = await db.partnership
    .create({ data: { requesterId: me, addresseeId: addressee.id } })
    .catch((err) => {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new HttpError(409, 'ALREADY_EXISTS', 'You already have an invite or partnership with this person');
      }
      throw err;
    });
  res.status(201).json({ partnershipId: id });
});

partnerRoutes.get('/', async (req, res) => {
  const me = req.session.userId!;
  const rows = await db.partnership.findMany({
    where: { OR: [{ requesterId: me }, { addresseeId: me }] },
    include: { requester: person, addressee: person },
    orderBy: { createdAt: 'desc' },
  });
  const view = (row: (typeof rows)[number]) => {
    const sentByMe = row.requesterId === me;
    return {
      partnershipId: row.id,
      user: sentByMe ? row.addressee : row.requester,
      myShare: sentByMe ? row.requesterShare : row.addresseeShare,
      theirShare: sentByMe ? row.addresseeShare : row.requesterShare,
      invitedAt: row.createdAt,
      since: row.respondedAt,
    };
  };
  const pending = rows.filter((row) => row.status === 'PENDING');
  res.json({
    accepted: rows.filter((row) => row.status === 'ACCEPTED').map(view),
    incoming: pending.filter((row) => row.addresseeId === me).map(view),
    outgoing: pending
      .filter((row) => row.requesterId === me)
      .map((row) => ({ partnershipId: row.id, user: { email: row.addressee.email } })),
  });
});

partnerRoutes.post('/:id/accept', async (req, res) => {
  const { count } = await db.partnership.updateMany({
    where: { id: req.params.id, addresseeId: req.session.userId!, status: 'PENDING' },
    data: { status: 'ACCEPTED', respondedAt: new Date() },
  });
  if (!count) throw notFound();
  res.status(204).end();
});

partnerRoutes.patch('/:id', async (req, res) => {
  const { share } = shareBody.parse(req.body);
  const me = req.session.userId!;
  const { id } = req.params;
  const [asRequester, asAddressee] = await db.$transaction([
    db.partnership.updateMany({ where: { id, requesterId: me }, data: { requesterShare: share } }),
    db.partnership.updateMany({ where: { id, addresseeId: me }, data: { addresseeShare: share } }),
  ]);
  if (!asRequester.count && !asAddressee.count) throw notFound();
  res.status(204).end();
});

partnerRoutes.delete('/:id', async (req, res) => {
  const me = req.session.userId!;
  const { count } = await db.partnership.deleteMany({
    where: { id: req.params.id, OR: [{ requesterId: me }, { addresseeId: me }] },
  });
  if (!count) throw notFound();
  res.status(204).end();
});

partnerRoutes.get('/:userId/compare', async (req, res) => {
  const { period, date } = compareQuery.parse(req.query);
  const me = req.session.userId!;
  const them = req.params.userId;
  const partnership = await db.partnership.findFirst({
    where: {
      status: 'ACCEPTED',
      OR: [
        { requesterId: me, addresseeId: them },
        { requesterId: them, addresseeId: me },
      ],
    },
    include: { requester: person, addressee: person },
  });
  if (!partnership) throw new HttpError(403, 'NOT_PARTNERS', 'You are not partners with this person');

  const theySent = partnership.requesterId === them;
  const theirShare = theySent ? partnership.requesterShare : partnership.addresseeShare;
  const range = periodContaining(date, period);
  const [mine, theirs] = await Promise.all([
    summaryFor(me, range, 'month'),
    summaryFor(them, range, 'month'),
  ]);
  res.json({
    range,
    me: partnerView(mine, 'TOTALS'),
    partner: {
      user: theySent ? partnership.requester : partnership.addressee,
      ...partnerView(theirs, theirShare),
    },
  });
});
