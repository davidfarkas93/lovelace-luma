import { localized } from "./localize";
import type { HomeAssistant } from "./types";
export function cameraEventLabel(hass: HomeAssistant | undefined, type?: string): string {
  const labels: Record<string, [string,string]> = {
    motion:["Motion","Mozgás"], person:["Person","Személy"], vehicle:["Vehicle","Jármű"],
    animal:["Animal","Állat"], package:["Package","Csomag"], ring:["Doorbell","Csengetés"],
    smartDetectLine:["Line crossing","Vonalátlépés"], smartDetectZone:["Zone motion","Zónamozgás"],
  };
  const names = labels[type || "motion"];
  return names ? localized(hass,...names) : (type || "").replaceAll("_"," ");
}

export async function signCameraPath(hass: HomeAssistant | undefined, path?: string, expires = 3600): Promise<string | undefined> {
  if (!path?.startsWith("/api/") || !hass?.callWS) return path;
  try {
    const result = await hass.callWS<{ path?: string } | string>({type:"auth/sign_path",path,expires});
    return typeof result === "string" ? result : result.path || path;
  } catch {
    return path;
  }
}
