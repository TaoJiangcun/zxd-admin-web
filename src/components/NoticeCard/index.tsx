import classNames from "classnames";

interface NoticeCardProps {
  className?: string;
  items: string[];
}

function NoticeIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      xmlnsXlink="http://www.w3.org/1999/xlink"
      fill="none"
      version="1.1"
      width="18"
      height="18"
      viewBox="0 0 18 18"
    >
      <path
        d="M16.875,9.0000029C16.875000999999997,4.650760200000001,13.349245,1.1250013307814,9.0000029,1.125000000001235C4.650760200000001,1.1249975904109,1.1250013307814,4.6507553999999995,1.125000000001235,8.9999981C1.1249975904109,13.34924,4.6507553999999995,16.874999000000003,8.9999981,16.875C13.34924,16.875000999999997,16.874999000000003,13.349245,16.875,9.0000029ZM9.5624981,4.500340899999999C9.5624981,4.500340899999999,9.5624981,10.6874933,9.5624981,10.6874933C9.5624981,10.6874933,8.4374981,10.6874933,8.4374981,10.6874933C8.4374981,10.6874933,8.4374981,4.500340899999999,8.4374981,4.500340899999999C8.4374981,4.500340899999999,9.5624981,4.500340899999999,9.5624981,4.500340899999999ZM8.3185711,12.374993C8.3185711,12.374993,9.6685705,12.374993,9.6685705,12.374993C9.6685705,12.374993,9.6685705,13.724994,9.6685705,13.724994C9.6685705,13.724994,8.3185711,13.724994,8.3185711,13.724994C8.3185711,13.724994,8.3185711,12.374993,8.3185711,12.374993Z"
        fill="#FAAD14"
        fillOpacity="1"
      />
    </svg>
  );
}

export function NoticeCard({ className, items }: NoticeCardProps) {
  if (items.length === 0) {
    return null;
  }

  return (
    <div
      className={classNames(
        "mb-4 flex items-start gap-[10px] rounded-[8px] bg-[#fff7e8] px-4 py-2",
        className,
      )}
    >
      <span aria-hidden className="mt-[2px] shrink-0">
        <NoticeIcon />
      </span>
      <div className="text-sm leading-[22px] text-[#181E29]">
        {items.length > 1 ? items.map((item, index) => (
          <div key={`${index}-${item}`}>{`${index + 1}、${item}`}</div>
        )) : <div>{`${items[0]}`}</div>}
      </div>
    </div>
  );
}
