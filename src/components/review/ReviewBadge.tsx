"use client";

import { useState, useEffect } from "react";
import { getDueCount } from "@/lib/review";

export default function ReviewBadge() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    setCount(getDueCount());
    const interval = setInterval(() => setCount(getDueCount()), 60000);
    return () => clearInterval(interval);
  }, []);

  if (count === 0) return null;

  return (
    <span className="ml-auto bg-orange-500 text-white text-[10px] font-bold min-w-[18px] h-[18px] rounded-full flex items-center justify-center px-1">
      {count > 99 ? "99+" : count}
    </span>
  );
}
