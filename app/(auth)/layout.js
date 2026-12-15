import ConsentAndAnalytics from "@/components/site/ConsentAndAnalytics";

/** Sign in / sign up: a full-screen page of its own, no site header or footer. */
export default function AuthLayout({ children }) {
  return (
    <>
      <main id="main">{children}</main>
      <ConsentAndAnalytics />
    </>
  );
}
