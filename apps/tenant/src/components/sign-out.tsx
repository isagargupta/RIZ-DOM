export function SignOutButton({ label, loginPath }: { label: string; loginPath: string }) {
  return (
    <form action="/api/auth/sign-out" method="post">
      <input type="hidden" name="next" value={loginPath} />
      <button type="submit" className="rz-button rz-button-ghost">
        {label}
      </button>
    </form>
  );
}
