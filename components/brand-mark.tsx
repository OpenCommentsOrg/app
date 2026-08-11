import Image from "next/image";

type BrandMarkProps = {
  className?: string;
};

export function BrandMark({ className }: BrandMarkProps) {
  return (
    <Image
      src="/logo.png"
      alt=""
      width={512}
      height={512}
      className={className}
      aria-hidden="true"
    />
  );
}
