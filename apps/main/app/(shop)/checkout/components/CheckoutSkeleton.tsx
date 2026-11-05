import { Skeleton } from '@repo/ui/skeleton';
import CheckoutSteps from './CheckoutSteps';

function FormFieldSkeleton({ wide = false }: { wide?: boolean }) {
  return (
    <div className={wide ? 'sm:col-span-2' : undefined}>
      <Skeleton className="mb-2 h-3 w-24 rounded-sm bg-zinc-100" />
      <Skeleton className="h-11 w-full rounded-none bg-zinc-100" />
    </div>
  );
}

function SectionHeadingSkeleton({ width = 'w-44' }: { width?: string }) {
  return (
    <div className="flex items-center gap-4">
      <Skeleton className={`h-6 ${width} rounded-sm bg-primary-50`} />
      <div className="h-px flex-1 bg-primary-50" />
    </div>
  );
}

export default function CheckoutSkeleton() {
  return (
    <div
      className="min-h-screen bg-white"
      aria-busy="true"
      aria-label="Loading checkout details"
      role="status"
    >
      <span className="sr-only">Loading checkout details</span>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8">
          <CheckoutSteps currentStep={2} />
        </div>

        <div className="grid grid-cols-1 gap-5 md:gap-10 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <div className="border border-primary-100 bg-white p-5 shadow-sm shadow-primary-50 sm:p-6">
              <div className="flex items-center gap-4">
                <Skeleton className="h-10 w-10 shrink-0 rounded-full bg-primary-50" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3 w-32 rounded-sm bg-zinc-100" />
                  <Skeleton className="h-3 w-3/5 rounded-sm bg-zinc-100" />
                </div>
              </div>
            </div>

            <div className="border border-primary-100 bg-white p-5 shadow-sm shadow-primary-50 sm:p-6 md:p-8">
              <SectionHeadingSkeleton width="w-40" />
              <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
                <FormFieldSkeleton />
                <FormFieldSkeleton />
                <FormFieldSkeleton wide />
                <FormFieldSkeleton />
                <FormFieldSkeleton />
                <FormFieldSkeleton />
                <FormFieldSkeleton />
              </div>
            </div>

            <div className="border border-primary-100 bg-white p-5 shadow-sm shadow-primary-50 sm:p-6 md:p-8">
              <SectionHeadingSkeleton width="w-48" />
              <div className="mt-6 space-y-3">
                <Skeleton className="h-12 w-full rounded-none bg-zinc-100" />
                <Skeleton className="h-3 w-4/5 rounded-sm bg-zinc-100" />
              </div>
            </div>

            <div className="border border-primary-100 bg-white p-5 shadow-sm shadow-primary-50 sm:p-6 md:p-8">
              <SectionHeadingSkeleton width="w-44" />
              <div className="mt-6 space-y-4">
                {[1, 2].map((item) => (
                  <div key={item} className="flex items-center gap-4 border border-primary-100 p-4">
                    <Skeleton className="h-5 w-5 shrink-0 rounded-full bg-primary-50" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-3 w-44 rounded-sm bg-zinc-100" />
                      <Skeleton className="h-3 w-2/3 rounded-sm bg-zinc-100" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="border border-primary-100 bg-white p-5 shadow-sm shadow-primary-50 sm:p-6 md:p-8 lg:sticky lg:top-10">
              <div className="flex justify-center">
                <Skeleton className="h-7 w-40 rounded-sm bg-primary-50" />
              </div>

              <div className="mt-8 space-y-5">
                {[1, 2].map((item) => (
                  <div
                    key={item}
                    className="flex items-center gap-4 border-b border-primary-50 pb-5"
                  >
                    <Skeleton className="h-16 w-16 shrink-0 rounded-sm bg-zinc-100" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-3 w-4/5 rounded-sm bg-zinc-100" />
                      <Skeleton className="h-3 w-20 rounded-sm bg-zinc-100" />
                    </div>
                    <Skeleton className="h-4 w-16 rounded-sm bg-zinc-100" />
                  </div>
                ))}
              </div>

              <div className="mt-7 space-y-4 border-t border-primary-50 pt-6">
                {[1, 2, 3].map((item) => (
                  <div key={item} className="flex items-center justify-between">
                    <Skeleton className="h-3 w-24 rounded-sm bg-zinc-100" />
                    <Skeleton className="h-3 w-16 rounded-sm bg-zinc-100" />
                  </div>
                ))}
                <div className="flex items-center justify-between border-t border-primary-100 pt-5">
                  <Skeleton className="h-6 w-20 rounded-sm bg-primary-50" />
                  <Skeleton className="h-7 w-28 rounded-sm bg-primary-50" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
