/* eslint-disable @next/next/no-img-element -- local SVG icons from Figma */

// The light-yellow 30px icon square of the details cards (Figma 10749:192713, D25)
export function InfoIcon({ kind }: { kind: 'mail' | 'user' | 'phone' | 'calendar' | 'whatsapp' }) {
  return (
    <span className="bg-[#FBEFCD] rounded-md size-7.5 flex items-center justify-center shrink-0">
      {kind === 'whatsapp' ? (
        <span className="border-[0.444px] border-[#60D669] rounded-[10.667px] p-[2.667px] flex">
          <img src="/icons/info-whatsapp.svg" width={10.6191} height={10.6667} alt="" />
        </span>
      ) : (
        <img src={`/icons/info-${kind}.svg`} width={16} height={16} alt="" />
      )}
    </span>
  )
}

export default InfoIcon
