import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthShell, Field, FormMessage, SubmitButton } from '../components/auth/AuthShell';
import { requestOtp, resetPassword, verifyOtp } from '../services/api';

const MOBILE_PATTERN = /^(\+91)?[6-9][0-9]{9}$/;

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState<'mobile' | 'otp' | 'password'>('mobile');
  const [mobileNumber, setMobileNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [info, setInfo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const run = async (action: () => Promise<void>) => {
    setError(null);
    setLoading(true);
    try {
      await action();
    } catch (err: any) {
      setError(err.message || 'Unable to connect to the server.');
    } finally {
      setLoading(false);
    }
  };

  const sendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!MOBILE_PATTERN.test(mobileNumber.trim())) {
      setError('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    run(async () => {
      const data = await requestOtp(mobileNumber);
      // The demo backend returns the OTP in its response, so it is shown here for testing.
      setInfo(data.otp ? `${data.message} Demo OTP: ${data.otp}` : data.message || 'OTP sent.');
      setStep('otp');
    });
  };

  const checkOtp = (e: React.FormEvent) => {
    e.preventDefault();
    run(async () => {
      const data = await verifyOtp(mobileNumber, otp);
      setResetToken(data.resetToken);
      setInfo(null);
      setStep('password');
    });
  };

  const savePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8 || newPassword.length > 72) {
      setError('Password must be between 8 and 72 characters.');
      return;
    }
    run(async () => {
      await resetPassword(resetToken, newPassword);
      navigate('/login', { replace: true });
    });
  };

  const titles = {
    mobile: ['FORGOT PASSWORD', 'Reset your password', 'Enter the mobile number of your account.'],
    otp: ['VERIFY', 'Enter the OTP', 'Enter the 6-digit code to continue.'],
    password: ['ALMOST DONE', 'Choose a new password', 'Use 8 to 72 characters.'],
  }[step];

  return (
    <AuthShell
      eyebrow={titles[0]}
      title={titles[1]}
      description={titles[2]}
      footer={
        <Link to="/login" className="text-rose-400 hover:text-rose-300 font-semibold">
          Back to login
        </Link>
      }
    >
      {step === 'mobile' && (
        <form onSubmit={sendOtp} className="space-y-4">
          <Field
            id="mobileNumber"
            label="Mobile Number"
            type="tel"
            maxLength={13}
            value={mobileNumber}
            onChange={(e) => setMobileNumber(e.target.value)}
            required
          />
          {error && <FormMessage type="error">{error}</FormMessage>}
          <SubmitButton loading={loading}>{loading ? 'Sending...' : 'Send OTP'}</SubmitButton>
        </form>
      )}

      {step === 'otp' && (
        <form onSubmit={checkOtp} className="space-y-4">
          {info && <FormMessage type="success">{info}</FormMessage>}
          <Field
            id="otp"
            label="OTP"
            inputMode="numeric"
            maxLength={6}
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            required
          />
          {error && <FormMessage type="error">{error}</FormMessage>}
          <SubmitButton loading={loading}>{loading ? 'Verifying...' : 'Verify OTP'}</SubmitButton>
        </form>
      )}

      {step === 'password' && (
        <form onSubmit={savePassword} className="space-y-4">
          <Field
            id="newPassword"
            label="New Password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            maxLength={72}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
          />
          {error && <FormMessage type="error">{error}</FormMessage>}
          <SubmitButton loading={loading}>{loading ? 'Saving...' : 'Reset password'}</SubmitButton>
        </form>
      )}
    </AuthShell>
  );
}
