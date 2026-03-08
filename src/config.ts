import { readFileSync,writeFileSync } from "fs";
import os from "os";
import path from "path";


export type Config = {
  dbUrl: string
  currentUserName?: string
}




export function readConfig(): Config {
  const path = getConfigFilePath();
  const data = readFileSync(path, "utf-8");
  const parsed = JSON.parse(data);

  return validateConfig(parsed);
}

export function setUser(userName: string): void {
  const config = readConfig();
  config.currentUserName = userName;
  writeConfig(config);
}



function validateConfig(rawConfig: any): Config{
 if (!rawConfig.db_url) {
    throw new Error("db_url is missing in config file");
  }

  if (typeof rawConfig.db_url !== "string") {
    throw new Error("db_url must be a string");
  }

  return {
    dbUrl: rawConfig.db_url,
    currentUserName: rawConfig.current_user_name,
  };
}


//helpers functions:



function getConfigFilePath(): string {
  return path.join(os.homedir(), ".gatorconfig.json");
}

function writeConfig(cfg: Config): void{
    const path = getConfigFilePath();
    const json = JSON.stringify({
    db_url: cfg.dbUrl,
    current_user_name: cfg.currentUserName,
  });
  writeFileSync(path, json);
}