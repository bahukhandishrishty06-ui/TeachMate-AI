import type { DocumentQuestion } from '@/types/document';

function TracingRow({ items }: { items: string[] }) {
  const safeItems = items.slice(0, 8);
  return (
    <div className="mt-3 space-y-2.5">
      {safeItems.map((glyph, idx) => (
        <div key={`trace-${idx}`} className="w-full overflow-hidden">
          <svg
            viewBox="0 0 600 68"
            className="w-full h-14 max-w-[560px]"
            role="img"
            aria-label={`Tracing guide for ${glyph}`}
          >
            {/* Four-line primary writing ruling */}
            <line x1="0" y1="10" x2="600" y2="10" stroke="#93C5FD" strokeWidth="1" />
            <line
              x1="0"
              y1="28"
              x2="600"
              y2="28"
              stroke="#FCA5A5"
              strokeWidth="1"
              strokeDasharray="4 4"
            />
            <line x1="0" y1="48" x2="600" y2="48" stroke="#93C5FD" strokeWidth="1.2" />
            <line x1="0" y1="62" x2="600" y2="62" stroke="#D1D5DB" strokeWidth="0.9" />

            {/* Model solid letter + 5 dotted trace repeats */}
            {Array.from({ length: 6 }).map((_, col) => {
              const x = 42 + col * 96;
              const isModel = col === 0;
              return (
                <text
                  key={col}
                  x={x}
                  y={47}
                  textAnchor="middle"
                  fontSize="38"
                  fontWeight="700"
                  fontFamily="Plus Jakarta Sans, Noto Sans Devanagari, sans-serif"
                  fill={isModel ? '#374151' : 'none'}
                  stroke={isModel ? 'none' : '#6B7280'}
                  strokeWidth={isModel ? 0 : 1.4}
                  strokeDasharray={isModel ? undefined : '2.5 3'}
                >
                  {glyph}
                </text>
              );
            })}
          </svg>
        </div>
      ))}
    </div>
  );
}

function CountingGrid({ count, objectName }: { count: number; objectName: string }) {
  const safeCount = Math.max(1, Math.min(20, Math.round(count)));
  const lower = objectName.toLowerCase();

  const renderShape = (idx: number) => {
    if (lower.includes('apple') || lower.includes('fruit') || lower.includes('ball')) {
      return (
        <svg key={idx} viewBox="0 0 36 36" className="h-9 w-9" aria-hidden="true">
          <circle cx="18" cy="20" r="11" fill="#FDEEE6" stroke="#9A4E27" strokeWidth="1.6" />
          <path d="M18 9 C19 5, 22 4, 24 6" fill="none" stroke="#2A6347" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    }
    if (lower.includes('heart')) {
      return (
        <svg key={idx} viewBox="0 0 36 36" className="h-9 w-9" aria-hidden="true">
          <path
            d="M18 29 C10 23, 6 18, 6 13 C6 9, 9 7, 12.5 7 C15 7, 17 8.5, 18 10.5 C19 8.5, 21 7, 23.5 7 C27 7, 30 9, 30 13 C30 18, 26 23, 18 29 Z"
            fill="#FDEEE6"
            stroke="#9A4E27"
            strokeWidth="1.6"
          />
        </svg>
      );
    }
    if (lower.includes('leaf') || lower.includes('tree')) {
      return (
        <svg key={idx} viewBox="0 0 36 36" className="h-9 w-9" aria-hidden="true">
          <path
            d="M10 26 C10 14, 18 7, 27 7 C27 17, 20 26, 10 26 Z"
            fill="#E7F3EC"
            stroke="#2A6347"
            strokeWidth="1.6"
          />
          <line x1="10" y1="26" x2="21" y2="15" stroke="#2A6347" strokeWidth="1.2" />
        </svg>
      );
    }
    // Default crisp star outline (also great for colouring!)
    return (
      <svg key={idx} viewBox="0 0 36 36" className="h-9 w-9" aria-hidden="true">
        <polygon
          points="18,4 22.1,13 31.8,14.1 24.5,20.8 26.5,30.5 18,25.6 9.5,30.5 11.5,20.8 4.2,14.1 13.9,13"
          fill="#FDF5DF"
          stroke="#826119"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </svg>
    );
  };

  return (
    <div className="mt-3 rounded-xl border border-dashed border-border p-3.5 space-y-2.5">
      <div className="flex flex-wrap gap-2.5">
        {Array.from({ length: safeCount }).map((_, idx) => renderShape(idx))}
      </div>
      <div className="flex items-center gap-2 text-xs text-muted-foreground pt-1">
        <span>Count the {objectName}:</span>
        <span className="inline-block h-7 w-14 rounded-lg border-2 border-foreground/40" />
      </div>
    </div>
  );
}

function JoinTheDots({ dotCount, shapeLabel }: { dotCount: number; shapeLabel?: string }) {
  const safeDots = Math.max(4, Math.min(16, Math.round(dotCount)));
  const cx = 130;
  const cy = 92;
  const rx = 74;
  const ry = 60;

  const points = Array.from({ length: safeDots }).map((_, i) => {
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / safeDots;
    const wobble = i % 2 === 0 ? 1 : 0.78;
    return {
      num: i + 1,
      x: cx + Math.cos(angle) * rx * wobble,
      y: cy + Math.sin(angle) * ry * wobble,
    };
  });

  return (
    <div className="mt-3 flex flex-col sm:flex-row sm:items-center gap-3 rounded-xl border border-dashed border-border p-3">
      <svg
        viewBox="0 0 260 184"
        className="w-full max-w-[260px] h-44 bg-white"
        role="img"
        aria-label={`Join the dots 1 to ${safeDots}`}
      >
        {points.map((pt) => (
          <g key={pt.num}>
            <circle cx={pt.x} cy={pt.y} r="3.5" fill="#1F2937" />
            <text
              x={pt.x + (pt.x >= cx ? 7 : -7)}
              y={pt.y + (pt.y >= cy ? 11 : -6)}
              textAnchor={pt.x >= cx ? 'start' : 'end'}
              fontSize="11"
              fontWeight="600"
              fill="#374151"
            >
              {pt.num}
            </text>
          </g>
        ))}
      </svg>
      <p className="text-xs text-muted-foreground leading-relaxed">
        Join the dots from <strong>1 to {safeDots}</strong>
        {shapeLabel ? ` to reveal the ${shapeLabel}` : ''}, then colour it!
      </p>
    </div>
  );
}

function ShapesColouring() {
  return (
    <div className="mt-3 flex flex-wrap items-center gap-6 rounded-xl border border-dashed border-border p-4">
      <svg viewBox="0 0 64 64" className="h-14 w-14" aria-label="Circle">
        <circle cx="32" cy="32" r="24" fill="none" stroke="#374151" strokeWidth="2" />
      </svg>
      <svg viewBox="0 0 64 64" className="h-14 w-14" aria-label="Square">
        <rect x="10" y="10" width="44" height="44" rx="4" fill="none" stroke="#374151" strokeWidth="2" />
      </svg>
      <svg viewBox="0 0 64 64" className="h-14 w-14" aria-label="Triangle">
        <polygon points="32,8 56,54 8,54" fill="none" stroke="#374151" strokeWidth="2" strokeLinejoin="round" />
      </svg>
      <svg viewBox="0 0 64 64" className="h-14 w-14" aria-label="Star">
        <polygon
          points="32,6 39,23 57,25 43,37 47,55 32,46 17,55 21,37 7,25 25,23"
          fill="none"
          stroke="#374151"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

function DrawingBox({ hint }: { hint?: string }) {
  return (
    <div className="mt-3 flex h-36 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-foreground/25 bg-white p-4 text-center">
      <p className="text-xs text-muted-foreground">
        {hint ? `Draw and colour: ${hint}` : 'Draw and colour inside this box'}
      </p>
    </div>
  );
}

export function renderEarlyLearningActivity(question: DocumentQuestion) {
  const payload = question.payload ?? {};

  if (question.question_type === 'tracing' && Array.isArray(payload.trace_items) && payload.trace_items.length > 0) {
    return <TracingRow items={payload.trace_items.map(String)} />;
  }

  if (question.question_type === 'counting' || (typeof payload.count === 'number' && payload.count > 0)) {
    const count = typeof payload.count === 'number' ? payload.count : 5;
    const objectName = typeof payload.object_name === 'string' ? payload.object_name : 'stars';
    return <CountingGrid count={count} objectName={objectName} />;
  }

  if (question.question_type === 'join_the_dots') {
    const dotCount = typeof payload.dot_count === 'number' ? payload.dot_count : 8;
    const shapeLabel = typeof payload.shape_label === 'string' ? payload.shape_label : undefined;
    return <JoinTheDots dotCount={dotCount} shapeLabel={shapeLabel} />;
  }

  if (question.question_type === 'colours_shapes') {
    return <ShapesColouring />;
  }

  if (question.question_type === 'drawing_colouring') {
    const hint = typeof payload.drawing_hint === 'string' ? payload.drawing_hint : undefined;
    return <DrawingBox hint={hint} />;
  }

  return null;
}
