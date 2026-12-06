import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react';
import { z } from 'zod';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { BrandLogo } from '@/components/common/BrandLogo';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { ROUTES } from '@/lib/routes';
import { authService, DEMO_CREDENTIALS } from '@/services/authService';

const loginSchema = z.object({
  email: z.string().email('Enter a valid work email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  rememberMe: z.boolean(),
});

type LoginFormValues = z.infer<typeof loginSchema>;

const forgotSchema = z.object({
  email: z.string().email('Enter a valid work email address'),
});

type ForgotFormValues = z.infer<typeof forgotSchema>;

export function LoginPage() {
  const { isAuthenticated, login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotSuccessMessage, setForgotSuccessMessage] = useState<string | null>(null);

  const fromPath = (location.state as { from?: string } | null)?.from || ROUTES.DASHBOARD;

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: DEMO_CREDENTIALS.email,
      password: DEMO_CREDENTIALS.password,
      rememberMe: true,
    },
  });

  const forgotForm = useForm<ForgotFormValues>({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: '' },
  });

  if (isAuthenticated) {
    return <Navigate to={fromPath} replace />;
  }

  const onSubmit = async (values: LoginFormValues) => {
    setAuthError(null);
    try {
      const signedInUser = await login(values);
      showToast({
        type: 'success',
        title: `Welcome back, ${signedInUser.name}`,
        description: 'Signed in to Meridian Freight Forwarding workspace.',
      });
      navigate(fromPath, { replace: true });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to sign in. Please try again.';
      setAuthError(message);
    }
  };

  const onForgotSubmit = async (values: ForgotFormValues) => {
    const result = await authService.requestPasswordReset(values.email);
    setForgotSuccessMessage(result.message);
    showToast({
      type: 'info',
      title: 'Reset request recorded',
      description: 'Mock password reset confirmation displayed.',
    });
  };

  const fillDemoCredentials = () => {
    setValue('email', DEMO_CREDENTIALS.email, { shouldValidate: true });
    setValue('password', DEMO_CREDENTIALS.password, { shouldValidate: true });
    setAuthError(null);
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Left operations context panel (hidden on small screens) */}
      <div className="hidden w-[44%] flex-col justify-between border-r border-slate-200 bg-slate-900 p-10 text-slate-200 lg:flex">
        <div>
          <BrandLogo theme="dark" />
          <div className="mt-12 max-w-md">
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-400">
              Operations Control Workspace
            </p>
            <h1 className="mt-3 text-2xl font-semibold tracking-tight text-white">
              Resolve shipment exceptions before they become customs delays.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-400">
              CargoFlow AI gives freight forwarding teams one structured workspace to verify
              shipping documents, catch mismatches early, assign owners, and draft partner updates.
            </p>

            <ul className="mt-8 space-y-4">
              {[
                'Missing document & cutoff tracking across Ocean, Air, and Road',
                'Cross-document discrepancy review with clear evidence trails',
                'Owner assignment, SLA due dates, and partner communication drafts',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-slate-300">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="rounded-lg border border-slate-800 bg-slate-800/40 p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
            <ShieldCheck className="h-4 w-4 text-teal-400" />
            <span>Frontend Demo Mode Active</span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
            Authentication is isolated behind an API service boundary for local demonstration. No
            external credentials are required.
          </p>
        </div>
      </div>

      {/* Right login card */}
      <div className="flex flex-1 flex-col items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <BrandLogo />
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-7 shadow-xs sm:p-8">
            <div className="mb-6">
              <h2 className="text-lg font-semibold text-slate-900">Sign in to CargoFlow AI</h2>
              <p className="mt-1 text-sm text-slate-500">
                Access your freight operations and exception coordination workspace.
              </p>
            </div>

            {authError && (
              <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                {authError}
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              <Input
                label="Work email"
                type="email"
                autoComplete="email"
                placeholder="name@company.com"
                leftIcon={<Mail className="h-4 w-4" />}
                error={errors.email?.message}
                {...register('email')}
              />

              <Input
                label="Password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
                leftIcon={<Lock className="h-4 w-4" />}
                error={errors.password?.message}
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="rounded p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                }
                {...register('password')}
              />

              <div className="flex items-center justify-between pt-0.5">
                <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    className="h-3.5 w-3.5 rounded border-slate-300 text-teal-600 focus:ring-teal-600"
                    {...register('rememberMe')}
                  />
                  <span>Remember me on this device</span>
                </label>

                <button
                  type="button"
                  onClick={() => {
                    setForgotSuccessMessage(null);
                    forgotForm.reset();
                    setForgotOpen(true);
                  }}
                  className="text-xs font-medium text-teal-700 hover:text-teal-800 cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>

              <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>
                Sign in
              </Button>
            </form>

            <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-slate-700">Demo Coordinator Account</p>
                  <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                    {DEMO_CREDENTIALS.email}
                  </p>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={fillDemoCredentials}>
                  Use demo
                </Button>
              </div>
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-slate-400">
            CargoFlow AI · Freight Operations &amp; Exception Platform
          </p>
        </div>
      </div>

      {/* Forgot Password Modal */}
      <Modal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Reset workspace password"
        description="Enter your work email and we will send password reset instructions."
        size="sm"
      >
        {forgotSuccessMessage ? (
          <div className="space-y-4">
            <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-800">
              {forgotSuccessMessage}
            </div>
            <div className="flex justify-end">
              <Button variant="primary" size="sm" onClick={() => setForgotOpen(false)}>
                Back to sign in
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={forgotForm.handleSubmit(onForgotSubmit)} className="space-y-4">
            <Input
              label="Work email"
              type="email"
              placeholder="elena.vance@meridianfreight.example"
              error={forgotForm.formState.errors.email?.message}
              {...forgotForm.register('email')}
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setForgotOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" loading={forgotForm.formState.isSubmitting}>
                Send reset link
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
