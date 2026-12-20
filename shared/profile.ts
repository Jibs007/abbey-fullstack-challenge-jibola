import { z } from 'zod';

export const STATES = [
  'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno', 'Cross River', 'Delta',
  'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'FCT', 'Gombe', 'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi',
  'Kogi', 'Kwara', 'Lagos', 'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto',
  'Taraba', 'Yobe', 'Zamfara',
] as const;

const isAdult = (born: string) => {
  const today = new Date(Date.now() + 60 * 60 * 1000).toISOString().slice(0, 10); // Lagos is UTC+1
  return born <= `${Number(today.slice(0, 4)) - 18}${today.slice(4)}`;
};

const personName = (message: string) => z.string().trim().min(1, message).max(60, 'Use 60 characters or fewer');

// One set of rules for both sides: the form shows the messages and the server enforces them.
export const profileSchema = z.object({
  firstName: personName('Enter your first name'),
  lastName: personName('Enter your last name'),
  phone: z
    .string()
    .transform((phone) => phone.replace(/[\s-]/g, '').replace(/^0/, '+234'))
    .pipe(z.string().regex(/^\+234[789]\d{9}$/, 'Enter a Nigerian mobile number, like +234 803 123 4567')),
  dateOfBirth: z.iso
    .date('Enter a real date, like 14/05/1996')
    .refine((born) => born >= '1900-01-01', 'Enter a real date, like 14/05/1996')
    .refine(isAdult, 'You must be 18 or older'),
  stateOfResidence: z.enum(STATES, 'Choose your state'),
  consent: z.literal(true, 'Please agree before continuing'),
});
