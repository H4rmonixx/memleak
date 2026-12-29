import type { SVGProps } from "react";

export function Logo({
  className = "w-8",
  ...props
}: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 23.562208 27.968788"
      fill="none"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <g transform="translate(-24.746818,-37.111702)">
        <g transform="rotate(180 36.5279245 51.096096)">
          <path
            d="M 26.328804,38.903584 45.887453,37.644199 47.776531,64.547996 25.279316,62.099192 Z"
            fill="#ffffff"
          />
          <path
            d="m 44.682473,42.708333 -4.918159,14.631156 -1.843811,4.467737 -2.587951,-14.687248 -2.530073,10.219511 h -1.80247 L 27.742333,45.02812 h 1.678447 l 3.704885,6.369736 2.546609,-10.236047 0.544977,3.866311 2.571414,10.335266 2.571415,-10.335266 z"
            fill="#7c3aed"
          />
          <path
            d="M 26.328804,38.903584 45.887453,37.644199 47.776531,64.547996 25.279316,62.099192 Z"
            stroke="#6d28d9"
            strokeWidth="1.065"
            strokeLinejoin="round"
          />
        </g>
      </g>
    </svg>
  );
}
