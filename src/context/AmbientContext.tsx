import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useMemo,
  useRef,
} from "react";
import {
  AmbientPalette,
  BRAND_PALETTE,
  extractPalette,
} from "@/lib/ambientPalette";

interface AmbientContextType {
  ambientColor: string;
  /** Image ambiante de la page (backdrop du film/série affiché en hero) */
  ambientImage: string | null;
  ambientVideo: string | null;
  /** Palette extraite de l'image ambiante */
  palette: AmbientPalette;
  setAmbientColor: (color: string) => void;
  /** Définit l'image ambiante (source unique : le hero / la page film) */
  setAmbientImage: (image: string | null) => void;
  setAmbientBase: (image: string | null) => void;
  setAmbientVideo: (video: string | null) => void;
}

const AmbientContext = createContext<AmbientContextType | undefined>(undefined);

export const AmbientProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [ambientColor, setAmbientColorState] = useState("hsla(312, 69%, 45%, 0.4)");
  const [ambientImage, setAmbientImageState] = useState<string | null>(null);
  const [ambientVideo, setAmbientVideo] = useState<string | null>(null);
  const [palette, setPalette] = useState<AmbientPalette>(BRAND_PALETTE);

  const requestIdRef = useRef(0);

  const updateColor = useCallback((color: string) => {
    setAmbientColorState(color);
    if (typeof document !== "undefined") {
      document.documentElement.style.setProperty("--ambient-color", color);
    }
  }, []);

  const setAmbientImage = useCallback((image: string | null) => {
    setAmbientImageState((current) => (current === image ? current : image));
  }, []);

  const setAmbientBase = setAmbientImage;

  // Extrait la palette de l'image ambiante (une seule image : le hero / backdrop)
  useEffect(() => {
    const requestId = ++requestIdRef.current;

    if (!ambientImage) {
      setPalette((current) => (current.key === BRAND_PALETTE.key ? current : BRAND_PALETTE));
      return;
    }

    let alive = true;
    extractPalette(ambientImage).then((next) => {
      if (alive && requestId === requestIdRef.current) {
        setPalette(next);
      }
    });

    return () => {
      alive = false;
    };
  }, [ambientImage]);

  // Expose la palette en variables CSS (surfaces en verre)
  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    root.style.setProperty("--ambient-1", palette.rgb[0]);
    root.style.setProperty("--ambient-2", palette.rgb[1]);
    root.style.setProperty("--ambient-3", palette.rgb[2]);
    root.style.setProperty("--ambient-hex-1", palette.hex[0]);
    root.style.setProperty("--ambient-hex-2", palette.hex[1]);
    root.style.setProperty("--ambient-hex-3", palette.hex[2]);
  }, [palette]);

  const value = useMemo(
    () => ({
      ambientColor,
      ambientImage,
      ambientVideo,
      palette,
      setAmbientColor: updateColor,
      setAmbientImage,
      setAmbientBase,
      setAmbientVideo,
    }),
    [
      ambientColor,
      ambientImage,
      ambientVideo,
      palette,
      updateColor,
      setAmbientImage,
      setAmbientBase,
    ]
  );

  return <AmbientContext.Provider value={value}>{children}</AmbientContext.Provider>;
};

export const AmbientBackground: React.FC = () => {
  const { ambientImage, ambientVideo, palette } = useAmbient();
  const [c1, c2, c3] = palette.rgb;

  return (
    <div className="dynamic-bg-container" aria-hidden="true">
      {/* Fond profond */}
      <div className="ambient-base" />

      {/* Halos colorés doux issus du film affiché (dégradés statiques, sans blur coûteux) */}
      <div className="ambient-color-layer" key={palette.key}>
        <div
          className="ambient-glow ambient-glow-1"
          style={{
            background: `radial-gradient(circle at 16% 18%, rgb(${c1} / 0.58) 0%, rgb(${c1} / 0) 62%)`,
          }}
        />
        <div
          className="ambient-glow ambient-glow-2"
          style={{
            background: `radial-gradient(circle at 84% 32%, rgb(${c2} / 0.5) 0%, rgb(${c2} / 0) 62%)`,
          }}
        />
        <div
          className="ambient-glow ambient-glow-3"
          style={{
            background: `radial-gradient(circle at 50% 92%, rgb(${c3} / 0.4) 0%, rgb(${c3} / 0) 64%)`,
          }}
        />
      </div>

      {/* Backdrop du film affiché en haut, flouté = nappe de couleur du poster */}
      {ambientVideo ? (
        <video src={ambientVideo} autoPlay loop muted playsInline className="ambient-video" />
      ) : ambientImage ? (
        <div
          key={ambientImage}
          className="ambient-poster-layer"
          style={{ backgroundImage: `url("${ambientImage}")` }}
        />
      ) : null}

      {/* Voile, reflet et vignettage = rendu verre dépoli */}
      <div className="ambient-veil" />
      <div className="ambient-sheen" />
      <div className="ambient-vignette" />
    </div>
  );
};

export const useAmbient = () => {
  const context = useContext(AmbientContext);
  if (!context) throw new Error("useAmbient must be used within AmbientProvider");
  return context;
};
