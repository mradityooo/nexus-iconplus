import { Poppins } from "next/font/google";

const loginFont = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export default function LoginLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <div className={loginFont.className}>{children}</div>;
}
