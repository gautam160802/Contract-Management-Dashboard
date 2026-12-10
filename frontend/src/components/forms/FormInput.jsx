export default function FormInput({ label, error, ...props }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium text-slate-700">{label}</span>
      {props.type === 'textarea' ? (
        <textarea {...props} type={undefined} className="min-h-28 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-slate-500" />
      ) : (
        <input {...props} className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-slate-500" />
      )}
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </label>
  );
}
