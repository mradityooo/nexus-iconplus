"use client";

type Props = {
  show: boolean;
  success: boolean;
  label: string;
};

export default function SubmitSpinner({ show, success, label }: Props) {
  if (!show) return null;

  return (
    <div
      role="status"
      className="nx-overlay fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-[#181818]/95"
    >
      {success ? (
        <svg className="nx-done" viewBox="0 0 64 64" aria-hidden="true">
          <circle className="nx-ring" cx="32" cy="32" r="29.5" pathLength="1" />
          <path className="nx-check" d="M19 33 L28 42 L46 23" pathLength="1" />
        </svg>
      ) : (
        <div className="nx-spinner" aria-hidden="true">
          <div className="nx-arc" />
          <div className="nx-head" />
        </div>
      )}
      <p className="px-6 text-center text-xs font-medium text-white/70">{label}</p>

      <style>{`
        .nx-overlay { animation: nx-fade 0.2s ease-out; }

        .nx-spinner, .nx-done { width: 64px; height: 64px; }
        .nx-spinner { position: relative; animation: nx-spin 0.9s linear infinite; }

        .nx-arc {
          position: absolute;
          inset: 0;
          border-radius: 50%;
          background: conic-gradient(#34d388 0deg, #34d388 75deg, transparent 110deg);
          -webkit-mask: radial-gradient(farthest-side, transparent calc(100% - 5px), #000 calc(100% - 4.5px));
          mask: radial-gradient(farthest-side, transparent calc(100% - 5px), #000 calc(100% - 4.5px));
        }

        .nx-head {
          position: absolute;
          top: 0;
          left: calc(50% - 2.5px);
          width: 5px;
          height: 5px;
          border-radius: 50%;
          background: #34d388;
        }

        /* lingkaran lalu centang digambar */
        .nx-ring, .nx-check {
          fill: none;
          stroke: #34d388;
          stroke-width: 5;
          stroke-linecap: round;
          stroke-linejoin: round;
          stroke-dasharray: 1 2;
          stroke-dashoffset: 1.01;
          animation: nx-draw 0.45s ease-out forwards;
        }
        .nx-check { animation-delay: 0.35s; animation-duration: 0.35s; }

        @keyframes nx-draw { to { stroke-dashoffset: 0; } }
        @keyframes nx-spin { to { transform: rotate(-360deg); } }
        @keyframes nx-fade { from { opacity: 0; } }

        @media (prefers-reduced-motion: reduce) {
          .nx-spinner { animation-duration: 2.4s; }
          .nx-overlay { animation: none; }
          .nx-ring, .nx-check { animation: none; stroke-dashoffset: 0; }
        }
      `}</style>
    </div>
  );
}
