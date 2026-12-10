import { Themed } from '../app/AppLayout'
import coverLight from '../../assets/gourney/raster/plan-trip-cover-header-light@3x.png'
import coverDark from '../../assets/gourney/raster/plan-trip-cover-header-dark@3x.png'

/** Trip cover: the uploaded photo, or the Figma green map card (185×120, 16px corners). */
export function TripCover({ url, className = '' }: { url: string | null; className?: string }) {
  if (url) {
    return <img src={url} alt="" className={`rounded-[16px] object-cover ${className}`} />
  }
  return (
    <span className={`relative block overflow-hidden rounded-[16px] ${className}`}>
      <Themed light={coverLight} dark={coverDark} className="absolute inset-0 h-full w-full object-cover" />
    </span>
  )
}
