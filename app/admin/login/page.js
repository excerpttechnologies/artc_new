import LoginForm from "../../../components/admin/LoginForm";

export const metadata = {
  title: "Admin login | AR TECHNOCRAFT",
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage({ searchParams }) {
  const params = await searchParams;
  const requestedPath = params?.next;
  const nextPath =
    typeof requestedPath === "string" &&
    requestedPath.startsWith("/admin") &&
    !requestedPath.startsWith("//")
      ? requestedPath
      : "/admin";

  return <LoginForm nextPath={nextPath} />;
}
