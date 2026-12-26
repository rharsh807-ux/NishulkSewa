import Brand from "./Brand";
import DemoNotice from "./DemoNotice";
import ThenNow from "./ThenNow";

const AuthLayout = ({ brandNote, title, subtitle, children, footnote }) => (
  <>
  <DemoNotice />
  <div className="grid min-h-screen bg-white lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
    <div className="lg:sticky lg:top-0 lg:h-screen">
      <ThenNow className="h-56 w-full sm:h-72 lg:h-full" />
    </div>

    <div className="flex flex-col px-5 py-8 sm:px-10 lg:px-16 lg:py-10">
      <Brand note={brandNote} />

      <main className="my-auto w-full max-w-md py-10">
        <h1 className="headline text-4xl">{title}</h1>
        {subtitle && <p className="mt-3 text-lg text-ink-soft">{subtitle}</p>}
        <div className="mt-8">{children}</div>
      </main>

      {footnote && <p className="text-sm text-ink-faint">{footnote}</p>}
    </div>
  </div>
  </>
);

export default AuthLayout;
