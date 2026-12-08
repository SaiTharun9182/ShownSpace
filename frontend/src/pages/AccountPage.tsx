import React, { useEffect, useState } from 'react';
import { Field, FormMessage, SubmitButton } from '../components/auth/AuthShell';
import { useAuth } from '../store/useAuth';
import { changePassword, fetchProfile, updateProfile } from '../services/api';

export default function AccountPage() {
  const { token, user, setSession } = useAuth();

  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [profileMsg, setProfileMsg] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordMsg, setPasswordMsg] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    fetchProfile()
      .then((p) => setFullName(p.fullName))
      .catch(() => undefined);
  }, []);

  const handleProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    setSavingProfile(true);
    try {
      const p = await updateProfile(fullName);
      if (token && user) setSession(token, { ...user, fullName: p.fullName });
      setProfileMsg({ type: 'success', text: 'Profile updated.' });
    } catch (err: any) {
      setProfileMsg({ type: 'error', text: err.message });
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMsg(null);
    if (newPassword.length < 8 || newPassword.length > 72) {
      setPasswordMsg({ type: 'error', text: 'New password must be between 8 and 72 characters.' });
      return;
    }
    setSavingPassword(true);
    try {
      const message = await changePassword(currentPassword, newPassword);
      setPasswordMsg({ type: 'success', text: message });
      setCurrentPassword('');
      setNewPassword('');
    } catch (err: any) {
      setPasswordMsg({ type: 'error', text: err.message });
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-background text-brandText">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(214,163,74,0.13),transparent_22%),radial-gradient(circle_at_bottom,_rgba(36,74,125,0.18),transparent_30%)]" />
      <main className="relative z-10 max-w-xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="rounded-[22px] border border-[#D6A34A]/40 bg-[#101F35]/85 p-5 shadow-[0_0_25px_rgba(0,0,0,0.28)]">
          <p className="text-[11px] font-bold tracking-[0.18em] text-[#f7d98a] uppercase">Profile</p>
          <h1 className="mt-2 text-2xl font-black text-white">Account</h1>
        </div>

        <section className="rounded-[22px] border border-[#D6A34A]/25 bg-[#101F35]/85 p-6 shadow-[0_0_22px_rgba(0,0,0,0.24)]">
          <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-[#f7d98a] mb-4">Profile</h2>
          <form onSubmit={handleProfile} className="space-y-4">
            <Field id="mobile" label="Mobile Number" value={user?.mobileNumber ?? ''} readOnly disabled />
            <Field
              id="fullName"
              label="Full Name"
              maxLength={100}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
            {profileMsg && <FormMessage type={profileMsg.type}>{profileMsg.text}</FormMessage>}
            <SubmitButton loading={savingProfile}>{savingProfile ? 'Saving...' : 'Save changes'}</SubmitButton>
          </form>
        </section>

        <section className="rounded-[22px] border border-[#D6A34A]/25 bg-[#101F35]/85 p-6 shadow-[0_0_22px_rgba(0,0,0,0.24)]">
          <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-[#f7d98a] mb-4">Change password</h2>
          <form onSubmit={handlePassword} className="space-y-4">
            <Field
              id="currentPassword"
              label="Current Password"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
            />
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
            {passwordMsg && <FormMessage type={passwordMsg.type}>{passwordMsg.text}</FormMessage>}
            <SubmitButton loading={savingPassword}>{savingPassword ? 'Updating...' : 'Update password'}</SubmitButton>
          </form>
        </section>
      </main>
    </div>
  );
}
