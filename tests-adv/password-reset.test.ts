import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { prisma } from '@/lib/db';
import { hashPassword, verifyPassword } from '@/lib/auth';
import { resendService } from '@/services/resend-service';
import { issueResetCode, MAX_CODE_ATTEMPTS, resetPasswordWithCode } from '@/lib/password-reset';

const email = `reset-${Date.now()}@qa.invalid`;
const NEW_PASSWORD = 'Zaytoun-River-42';
let employeeId = '';
let roleId = '';

const sent = vi.spyOn(resendService, 'sendEmail').mockResolvedValue({ success: true });
const lastCode = () => sent.mock.calls.at(-1)![0].text!.match(/\d{6}/)![0];
const wrongCode = (code: string) => (code === '000000' ? '111111' : '000000');
const reset = (code: string, password = NEW_PASSWORD) => resetPasswordWithCode({ email, code, password });

describe('forgot password', () => {
  beforeAll(async () => {
    const role = await prisma.role.create({ data: { name: `reset-test-${Date.now()}` } });
    roleId = role.id;
    const employee = await prisma.employee.create({
      data: { email, name: 'QA Reset', roleId, passwordHash: await hashPassword('Old-Password-1') },
    });
    employeeId = employee.id;
  });

  beforeEach(async () => {
    await prisma.passwordResetCode.deleteMany({ where: { employeeId } });
    sent.mockClear();
  });

  afterAll(async () => {
    await prisma.auditLog.deleteMany({ where: { employeeId } });
    await prisma.employee.delete({ where: { id: employeeId } });
    await prisma.role.delete({ where: { id: roleId } });
  });

  it('sends nothing for an unknown email', async () => {
    await issueResetCode('nobody@qa.invalid');
    expect(sent).not.toHaveBeenCalled();
  });

  it('sends nothing for a disabled account', async () => {
    await prisma.employee.update({ where: { id: employeeId }, data: { isActive: false } });
    await issueResetCode(email);
    await prisma.employee.update({ where: { id: employeeId }, data: { isActive: true } });
    expect(sent).not.toHaveBeenCalled();
  });

  it('emails the code to the employee and stores only a hash', async () => {
    await issueResetCode(email.toUpperCase());
    expect(sent.mock.calls[0][0].to).toBe(email);
    const record = await prisma.passwordResetCode.findUniqueOrThrow({ where: { employeeId } });
    expect(record.codeHash).not.toContain(lastCode());
  });

  it('changes the password, unlocks the account and signs out old sessions', async () => {
    await prisma.employee.update({ where: { id: employeeId }, data: { failedAttempts: 5, lockoutUntil: new Date(Date.now() + 60_000) } });
    await prisma.session.create({ data: { id: `reset-session-${Date.now()}`, employeeId, expiresAt: new Date(Date.now() + 60_000) } });
    await issueResetCode(email);

    expect(await reset(lastCode())).toEqual({ success: true });

    const employee = await prisma.employee.findUniqueOrThrow({ where: { id: employeeId } });
    expect(await verifyPassword(NEW_PASSWORD, employee.passwordHash)).toBe(true);
    expect(employee.failedAttempts).toBe(0);
    expect(employee.lockoutUntil).toBeNull();
    expect(await prisma.session.count({ where: { employeeId } })).toBe(0);
  });

  it('accepts a code only once', async () => {
    await issueResetCode(email);
    const code = lastCode();
    expect((await reset(code)).success).toBe(true);
    expect((await reset(code)).success).toBe(false);
  });

  it('rejects an expired code', async () => {
    await issueResetCode(email);
    await prisma.passwordResetCode.update({ where: { employeeId }, data: { expiresAt: new Date(Date.now() - 1000) } });
    expect((await reset(lastCode())).success).toBe(false);
  });

  it(`locks the code after ${MAX_CODE_ATTEMPTS} wrong guesses`, async () => {
    await issueResetCode(email);
    const code = lastCode();
    for (let i = 0; i < MAX_CODE_ATTEMPTS; i++) expect((await reset(wrongCode(code))).success).toBe(false);
    expect((await reset(code)).success).toBe(false);
  });

  it('gives the same answer for an unknown email as for a wrong code', async () => {
    await issueResetCode(email);
    const wrong = await reset(wrongCode(lastCode()));
    const unknown = await resetPasswordWithCode({ email: 'nobody@qa.invalid', code: '123456', password: NEW_PASSWORD });
    expect(unknown).toEqual(wrong);
  });

  it('refuses a weak password without using up the code', async () => {
    await issueResetCode(email);
    expect((await reset(lastCode(), '123')).success).toBe(false);
    expect((await prisma.passwordResetCode.findUniqueOrThrow({ where: { employeeId } })).attempts).toBe(0);
  });
});
