export default function LoadingSpinner({ label = 'Loading' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-20">
      <div className="relative h-12 w-12">
        <span className="absolute inset-0 animate-ping rounded-full bg-brand-400/30" />
        <span className="relative flex h-12 w-12 animate-spin items-center justify-center rounded-full border-2 border-brand-200 border-t-brand-600" />
      </div>
      <p className="text-sm font-medium text-slate-500">{label}</p>
    </div>
  );
}