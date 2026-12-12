import { AlertCircle } from 'lucide-react';

export default function ErrorState({ message, onRetry }) {
  return (
    <div className="card flex flex-col items-center border-red-200/80 bg-red-50/50 px-6 py-12 text-center">
      <AlertCircle className="text-red-500" size={32} />
      <p className="mt-4 max-w-md text-sm font-medium text-red-800">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-secondary mt-5">
          Try again
        </button>
      )}
    </div>
  );
}