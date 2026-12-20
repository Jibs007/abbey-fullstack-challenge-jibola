-- One partnership per pair of people, whichever of them sent the invite.
CREATE UNIQUE INDEX "Partnership_pair_key"
  ON "Partnership" (LEAST("requesterId", "addresseeId"), GREATEST("requesterId", "addresseeId"));
