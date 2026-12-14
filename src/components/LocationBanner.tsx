import type { LocationDefinition } from "../game/locations";
import { useI18n } from "../i18n";

interface LocationBannerProps {
  location: LocationDefinition;
  backgroundImage?: string;
  titleKey?: string;
  titleFallback?: string;
  isolated?: boolean;
}

export default function LocationBanner({
  location,
  backgroundImage = location.banner,
  titleKey = `location.${location.id}.name`,
  titleFallback = location.name,
  isolated = false,
}: LocationBannerProps) {
  const { t } = useI18n();
  return (
    <header className={`location-banner${isolated ? " location-banner-isolated" : ""}`}>
      <img src={backgroundImage} alt="" aria-hidden="true" />
      <div className="banner-shade" />
      <div className="location-title">
        <h1>{t(titleKey, titleFallback)}</h1>
      </div>
    </header>
  );
}
