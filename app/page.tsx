import TrackPlayer from "./TrackPlayer";
import { getTracks } from "../lib/getTracks";

export default async function Home() {
  const tracks = await getTracks();

  return <TrackPlayer tracks={tracks} />;
}
