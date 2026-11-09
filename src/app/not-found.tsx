import { ButtonLink, Page } from "@/components/ui/primitives";

export default function NotFound() {
  return (
    <Page className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <p className="text-[13px] font-medium text-brand">404</p>
      <h1 className="mt-2 text-[26px] font-semibold tracking-[-0.02em]">We couldn&apos;t find that page</h1>
      <p className="mt-2 max-w-md text-[14px] text-ink-2">
        The company or batch may have been renamed, or the link is mistyped. Press Ctrl K to search the directory.
      </p>
      <div className="mt-6 flex gap-2">
        <ButtonLink href="/" variant="primary">
          Browse companies
        </ButtonLink>
        <ButtonLink href="/overview">See the overview</ButtonLink>
      </div>
    </Page>
  );
}
