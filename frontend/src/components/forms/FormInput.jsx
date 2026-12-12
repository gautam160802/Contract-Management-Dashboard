export default function FormInput({ label, error, className = '', ...props }) {
  const fieldClass = `input-field ${error ? 'border-red-300 focus:border-red-400 focus:ring-red-400/20' : ''} ${className}`;
  return (
    <label className="block text-sm">
      <span className="mb-1.5 block font-medium text-slate-700">{label}</span>
      {props.type === 'textarea' ? (
        <textarea {...props} type={undefined} className={`min-h-28 ${fieldClass}`} />
      ) : (
        <input {...props} className={fieldClass} />
      )}
      {error && <span className="mt-1.5 block text-xs font-medium text-red-600">{error}</span>}
    </label>
  );
}