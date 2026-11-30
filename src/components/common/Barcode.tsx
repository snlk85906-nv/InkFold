import React from "react";
import { generateBarcodeSvgData } from "@/utils/barcode";

interface BarcodeProps {
  value: string;
  barWidth?: number;
  height?: number;
  displayValue?: boolean;
  className?: string;
  label?: string;
}

export const Barcode: React.FC<BarcodeProps> = ({
  value,
  barWidth = 1.8,
  height = 54,
  displayValue = true,
  className = "",
  label,
}) => {
  if (!value) return null;

  try {
    const { totalWidth, bars, text } = generateBarcodeSvgData(value, barWidth, height);

    return (
      <div className={`inline-flex max-w-full flex-col items-center select-none ${className}`}>
        <svg
          width={totalWidth}
          height={height}
          viewBox={`0 0 ${totalWidth} ${height}`}
          xmlns="http://www.w3.org/2000/svg"
          className="overflow-visible max-w-full h-auto"
          preserveAspectRatio="xMidYMid meet"
        >
          {bars.map((bar, idx) => (
            <rect
              key={idx}
              x={bar.x}
              y={0}
              width={bar.width}
              height={height}
              fill="#000000"
            />
          ))}
        </svg>
        {displayValue && (
          <span className="font-mono text-[11px] font-bold tracking-widest text-black mt-1">
            {label || text}
          </span>
        )}
      </div>
    );
  } catch (e) {
    // Fallback if encoding fails
    return (
      <div className={`font-mono text-xs font-bold border border-black px-2 py-1 ${className}`}>
        {value}
      </div>
    );
  }
};
