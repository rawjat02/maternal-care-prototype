import type { ReactNode } from "react";

export default function PhoneFrame({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#e7ebf3] py-6">
      <div className="relative w-[390px] max-w-full h-[844px] max-h-[92vh] bg-black rounded-[48px] p-[10px] shadow-2xl">
        <div className="relative w-full h-full bg-white rounded-[38px] overflow-hidden flex flex-col">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[120px] h-[26px] bg-black rounded-b-2xl z-50" />
          <div className="flex-1 relative overflow-hidden">{children}</div>
        </div>
      </div>
    </div>
  );
}
