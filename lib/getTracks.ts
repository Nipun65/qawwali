import fs from "fs";
import path from "path";
import { supabaseServer } from "./supabaseServer";

export type Track = {
  title: string;
  src: string;
};

const AUDIO_EXTENSIONS = [".mp3", ".wav", ".ogg", ".m4a", ".flac"];
const PUBLIC_PATH = path.join(process.cwd(), "public");
const LOCAL_STORAGE_PATH = path.join(PUBLIC_PATH, "storage");
const SUPABASE_STORAGE_BUCKET = process.env.SUPABASE_STORAGE_BUCKET ?? process.env.NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET;

const isAudioFile = (key: string) => AUDIO_EXTENSIONS.includes(path.extname(key).toLowerCase());

const formatTitle = (key: string) => {
  const base = path.basename(key, path.extname(key));
  return base.replace(/[-_]+/g, " ");
};

const getTrackUrl = async (bucket: string, key: string) => {
  const publicUrlResult = supabaseServer.storage.from(bucket).getPublicUrl(key);
  const publicUrl = publicUrlResult?.data?.publicUrl;
  if (publicUrl) {
    return publicUrl;
  }

  const { data: signedData, error: signedError } = await supabaseServer.storage
    .from(bucket)
    .createSignedUrl(key, 60 * 60);

  if (signedError || !signedData?.signedUrl) {
    return null;
  }

  return signedData.signedUrl;
};

const listAllObjects = async (bucket: string) => {
  const objects: Array<{ name: string; key?: string }> = [];
  let cursor: string | undefined;

  do {
    const { data, error } = await supabaseServer.storage.from(bucket).listV2({
      limit: 1000,
      prefix: "",
      cursor,
      with_delimiter: false,
    });

    if (error) {
      throw error;
    }

    if (!data) {
      break;
    }

    objects.push(...data.objects);
    cursor = data.nextCursor ?? undefined;
  } while (cursor);

  return objects;
};

const findAudioTracksInBucket = async (bucket: string) => {
  const objects = await listAllObjects(bucket);
  const keys = objects
    .map((object) => object.key ?? object.name)
    .filter((key): key is string => typeof key === "string")
    .filter(isAudioFile);

  const tracks = await Promise.all(
    keys.map(async (key) => {
      const src = await getTrackUrl(bucket, key);
      return src
        ? {
            title: formatTitle(key),
            src,
          }
        : null;
    })
  );

  return tracks.filter((track): track is Track => track !== null);
};

const getLocalFallbackTracks = (): Track[] => {
  if (!fs.existsSync(LOCAL_STORAGE_PATH)) {
    return [];
  }

  const findAudioFiles = (directory: string): string[] => {
    return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
      const entryPath = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        return findAudioFiles(entryPath);
      }
      if (!entry.isFile()) {
        return [];
      }
      return isAudioFile(entry.name) ? [entryPath] : [];
    });
  };

  return findAudioFiles(LOCAL_STORAGE_PATH).map((filePath) => {
    const relative = path.relative(PUBLIC_PATH, filePath).replace(/\\/g, "/");
    return {
      title: formatTitle(relative),
      src: `/${relative}`,
    };
  });
};

export async function getTracks(): Promise<Track[]> {
  const bucketsToTry = SUPABASE_STORAGE_BUCKET
    ? [SUPABASE_STORAGE_BUCKET]
    : [];

  if (!SUPABASE_STORAGE_BUCKET) {
    const { data: bucketData, error: bucketError } = await supabaseServer.storage.listBuckets();
    if (!bucketError && bucketData) {
      bucketsToTry.push(...bucketData.map((bucket) => bucket.name));
    }
  }

  for (const bucket of bucketsToTry) {
    try {
      const tracks = await findAudioTracksInBucket(bucket);
      if (tracks.length > 0) {
        return tracks;
      }
    } catch {
      continue;
    }
  }

  return getLocalFallbackTracks();
}
