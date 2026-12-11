/**
 * "Forgot password" for employees, following the OWASP Forgot Password Cheat Sheet:
 * nothing reveals whether an email has an account, the code is random, stored only
 * as a hash, expires, works once and allows few guesses.
 */
import { randomInt } from 'node:crypto';
import { prisma } from '@/lib/db';
import { hashPassword, verifyPassword } from '@/lib/auth';
import { validatePasswordPolicy } from '@/lib/password-policy';
import { resendService } from '@/services/resend-service';
import { wrapBaseEmail } from '@/emails/templates';

export const CODE_MINUTES = 10;
export const MAX_CODE_ATTEMPTS = 5;
const WRONG_CODE = 'الرمز غير صحيح أو انتهت صلاحيته. اطلب رمزاً جديداً وحاول مرة أخرى.';

function findActiveEmployee(email: string) {
  return prisma.employee.findFirst({
    where: { email: { equals: email.trim(), mode: 'insensitive' }, isActive: true },
  });
}

async function sendSecurityEmail(to: string, subject: string, title: string, body: string, text: string) {
  const result = await resendService.sendEmail({
    to,
    subject,
    html: wrapBaseEmail(title, 'أمان الحساب', body),
    text,
    type: 'security',
  });
  // Never log the message itself: it can contain the code.
  if (!result.success) console.error(`[Password Reset] email failed: ${result.error}`);
}

/** Emails a new code if the address belongs to an active employee. Returns nothing either way. */
export async function issueResetCode(email: string): Promise<void> {
  const employee = await findActiveEmployee(email);
  if (!employee) return;

  const code = randomInt(0, 1_000_000).toString().padStart(6, '0');
  const data = {
    codeHash: await hashPassword(code),
    expiresAt: new Date(Date.now() + CODE_MINUTES * 60 * 1000),
    attempts: 0,
    createdAt: new Date(),
  };
  await prisma.passwordResetCode.upsert({
    where: { employeeId: employee.id },
    update: data,
    create: { employeeId: employee.id, ...data },
  });

  await sendSecurityEmail(
    employee.email,
    'رمز إعادة تعيين كلمة المرور | بُقجة',
    'رمز إعادة تعيين كلمة المرور',
    `<p style="font-size:15px">استخدم هذا الرمز لتعيين كلمة مرور جديدة:</p>
     <p dir="ltr" style="font-size:32px;font-weight:bold;letter-spacing:8px;text-align:center">${code}</p>
     <p style="font-size:14px">صالح لمدة ${CODE_MINUTES} دقائق ولمرة واحدة. إذا لم تطلبه فتجاهل هذه الرسالة، ولن يتغير شيء.</p>`,
    `رمز إعادة تعيين كلمة المرور: ${code} (صالح لمدة ${CODE_MINUTES} دقائق)`,
  );
}

// Compared against when there is no code, so a miss takes as long as a wrong guess.
let decoyHash: Promise<string> | undefined;

export async function resetPasswordWithCode(input: {
  email: string;
  code: string;
  password: string;
  ipAddress?: string;
}): Promise<{ success: true } | { success: false; error: string }> {
  const policy = validatePasswordPolicy(input.password, input.email.trim());
  if (!policy.isValid) return { success: false, error: policy.error! };

  const employee = await findActiveEmployee(input.email);
  let record = null;
  if (employee) {
    // Count the attempt before checking it, so parallel guesses cannot exceed the limit.
    const claimed = await prisma.passwordResetCode.updateMany({
      where: { employeeId: employee.id, attempts: { lt: MAX_CODE_ATTEMPTS }, expiresAt: { gt: new Date() } },
      data: { attempts: { increment: 1 } },
    });
    if (claimed.count === 1) {
      record = await prisma.passwordResetCode.findUnique({ where: { employeeId: employee.id } });
    }
  }

  decoyHash ??= hashPassword('no-such-code');
  const matches = await verifyPassword(input.code, record?.codeHash ?? (await decoyHash));
  if (!employee || !record || !matches) return { success: false, error: WRONG_CODE };

  const passwordHash = await hashPassword(input.password);
  const used = await prisma.$transaction(async (tx) => {
    // Deleting first makes the code single-use even if submitted twice at once.
    const consumed = await tx.passwordResetCode.deleteMany({
      where: { employeeId: employee.id, codeHash: record.codeHash },
    });
    if (consumed.count !== 1) return false;

    await tx.employee.update({
      where: { id: employee.id },
      data: { passwordHash, failedAttempts: 0, lockoutUntil: null, mustChangePassword: false, bootstrapCredential: false },
    });
    // Sign out every device. Two-factor settings stay as they are.
    await tx.session.deleteMany({ where: { employeeId: employee.id } });
    await tx.pendingMfaChallenge.deleteMany({ where: { employeeId: employee.id } });
    await tx.auditLog.create({
      data: {
        employeeId: employee.id,
        action: 'PASSWORD_RESET_BY_EMAIL',
        entityType: 'Employee',
        entityId: employee.id,
        ipAddress: input.ipAddress,
      },
    });
    return true;
  });
  if (!used) return { success: false, error: WRONG_CODE };

  await sendSecurityEmail(
    employee.email,
    'تم تغيير كلمة المرور | بُقجة',
    'تم تغيير كلمة المرور',
    '<p style="font-size:15px">تم تغيير كلمة مرور حسابك الآن. إذا لم تكن أنت من غيّرها فتواصل مع المدير فوراً.</p>',
    'تم تغيير كلمة مرور حسابك. إذا لم تكن أنت من غيّرها فتواصل مع المدير فوراً.',
  );
  return { success: true };
}
