import { useEffect, useState } from "react";
import {
  DEFAULT_PLAYER_SERVERS,
  getEnabledPlayerServers,
  type PlayerMediaType,
  type PlayerServer,
} from "@/services/playerServers";

export const usePlayerServers = (mediaType: Exclude<PlayerMediaType, "both">) => {
  const [servers, setServers] = useState<PlayerServer[]>(() =>
    DEFAULT_PLAYER_SERVERS.filter(
      (server) => server.type === "both" || server.type === mediaType
    )
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getEnabledPlayerServers(mediaType)
      .then((nextServers) => {
        if (active) setServers(nextServers);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [mediaType]);

  return { servers, loading };
};
