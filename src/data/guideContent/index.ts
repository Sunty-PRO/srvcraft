import type { GuideContent } from '../guides';
import minecraftLinuxDockerDeploy from './minecraft-linux-docker-deploy';
import paper121Optimization from './paper-1-21-optimization';
import minecraftMotdWhitelistAnnouncements from './minecraft-motd-whitelist-announcements';
import valheimLinuxDockerModifiers from './valheim-linux-docker-modifiers';
import valheimBackupsAdminCrossplay from './valheim-backups-admin-crossplay';
import valheimBepinexValheimPlusModding from './valheim-bepinex-valheim-plus-modding';
import zomboidLinuxSteamcmdDeploy from './zomboid-linux-steamcmd-deploy';
import zomboidServertestIniWorkshopMods from './zomboid-servertest-ini-workshop-mods';
import zomboidSandboxvarsAdminRcon from './zomboid-sandboxvars-admin-rcon';
import palworldLinuxSteamcmdDockerDeploy from './palworld-linux-steamcmd-docker-deploy';
import palworldSettingsIniPerformance from './palworld-settings-ini-performance';
import palworldRconRestApiAdmin from './palworld-rcon-rest-api-admin';
import rustLinuxSteamcmdDeploy from './rust-linux-steamcmd-deploy';
import rustServerCfgRconWipes from './rust-server-cfg-rcon-wipes';
import rustOxideUmodCarbonPlugins from './rust-oxide-umod-carbon-plugins';
import enshroudedDedicatedServerSetup from './enshrouded-dedicated-server-setup';
import enshroudedServerJsonDifficultySettings from './enshrouded-server-json-difficulty-settings';
import enshroudedRamRequirementsBackupGuide from './enshrouded-ram-requirements-backup-guide';
import vRisingDedicatedServerSetup from './v-rising-dedicated-server-setup';
import vRisingServerSettingsExplained from './v-rising-server-settings-explained';
import vRisingRamPerformanceBackup from './v-rising-ram-performance-backup';
import sevenDaysDedicatedServerSetup from './seven-days-to-die-dedicated-server-setup';
import sevenDaysServerConfigXmlExplained from './seven-days-to-die-serverconfig-xml-explained';
import sevenDaysRamPerformanceBackup from './seven-days-to-die-ram-performance-backup';
import minecraftPaperBeginnerQuickstart from './minecraft-paper-beginner-quickstart';
import valheimBeginnerQuickstart from './valheim-beginner-quickstart';
import zomboidBeginnerQuickstart from './zomboid-beginner-quickstart';
import palworldBeginnerQuickstart from './palworld-beginner-quickstart';
import rustBeginnerQuickstart from './rust-beginner-quickstart';
import enshroudedBeginnerQuickstart from './enshrouded-beginner-quickstart';
import vRisingBeginnerQuickstart from './v-rising-beginner-quickstart';
import sevenDaysBeginnerQuickstart from './seven-days-to-die-beginner-quickstart';
import kenshiBeginnerQuickstart from './kenshi-beginner-quickstart';
import kenshiDedicatedServerSetup from './kenshi-dedicated-server-setup';
import kenshiServerJsonSettingsExplained from './kenshi-server-json-settings-explained';
import kenshiRamCpuModSyncBackup from './kenshi-ram-cpu-mod-sync-backup';

export const GUIDE_CONTENTS: Record<string, GuideContent> = {
  'minecraft-linux-docker-deploy': minecraftLinuxDockerDeploy,
  'paper-1-21-optimization': paper121Optimization,
  'minecraft-motd-whitelist-announcements': minecraftMotdWhitelistAnnouncements,
  'valheim-linux-docker-modifiers': valheimLinuxDockerModifiers,
  'valheim-backups-admin-crossplay': valheimBackupsAdminCrossplay,
  'valheim-bepinex-valheim-plus-modding': valheimBepinexValheimPlusModding,
  'zomboid-linux-steamcmd-deploy': zomboidLinuxSteamcmdDeploy,
  'zomboid-servertest-ini-workshop-mods': zomboidServertestIniWorkshopMods,
  'zomboid-sandboxvars-admin-rcon': zomboidSandboxvarsAdminRcon,
  'palworld-linux-steamcmd-docker-deploy': palworldLinuxSteamcmdDockerDeploy,
  'palworld-settings-ini-performance': palworldSettingsIniPerformance,
  'palworld-rcon-rest-api-admin': palworldRconRestApiAdmin,
  'rust-linux-steamcmd-deploy': rustLinuxSteamcmdDeploy,
  'rust-server-cfg-rcon-wipes': rustServerCfgRconWipes,
  'rust-oxide-umod-carbon-plugins': rustOxideUmodCarbonPlugins,
  'enshrouded-dedicated-server-setup': enshroudedDedicatedServerSetup,
  'enshrouded-server-json-difficulty-settings': enshroudedServerJsonDifficultySettings,
  'enshrouded-ram-requirements-backup-guide': enshroudedRamRequirementsBackupGuide,
  'v-rising-dedicated-server-setup': vRisingDedicatedServerSetup,
  'v-rising-server-settings-explained': vRisingServerSettingsExplained,
  'v-rising-ram-performance-backup': vRisingRamPerformanceBackup,
  'seven-days-to-die-dedicated-server-setup': sevenDaysDedicatedServerSetup,
  'seven-days-to-die-serverconfig-xml-explained': sevenDaysServerConfigXmlExplained,
  'seven-days-to-die-ram-performance-backup': sevenDaysRamPerformanceBackup,
  'minecraft-paper-beginner-quickstart': minecraftPaperBeginnerQuickstart,
  'valheim-beginner-quickstart': valheimBeginnerQuickstart,
  'zomboid-beginner-quickstart': zomboidBeginnerQuickstart,
  'palworld-beginner-quickstart': palworldBeginnerQuickstart,
  'rust-beginner-quickstart': rustBeginnerQuickstart,
  'enshrouded-beginner-quickstart': enshroudedBeginnerQuickstart,
  'v-rising-beginner-quickstart': vRisingBeginnerQuickstart,
  'seven-days-to-die-beginner-quickstart': sevenDaysBeginnerQuickstart,
  'kenshi-beginner-quickstart': kenshiBeginnerQuickstart,
  'kenshi-dedicated-server-setup': kenshiDedicatedServerSetup,
  'kenshi-server-json-settings-explained': kenshiServerJsonSettingsExplained,
  'kenshi-ram-cpu-mod-sync-backup': kenshiRamCpuModSyncBackup,
};

export function getGuideContent(slug: string): GuideContent | undefined {
  return GUIDE_CONTENTS[slug];
}
