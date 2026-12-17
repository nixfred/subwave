# Music folder — an example source plugin

Plays audio files straight from a folder, with no music server. It is the worked example for [`docs/music-source-plugins.md`](../../../music-source-plugins.md): one dependency-free ES module, about 200 lines.

## Layout it reads

```
/music/
  Artist/
    Album/
      01 Song title.flac
      02 Another.mp3
      cover.jpg
```

Artist and album come from the folder names, track number and title from the file name. No tags are read, so there are no genres or years. Normally the station's analyzer measures durations.

For an already measured collection, an optional `.subwave-durations.json` at the music root makes lengths available before analysis. Key each recording by its slash-separated relative path. Use positive whole seconds, byte size and modification time truncated to Unix milliseconds. The plugin ignores stale rows, missing files and invalid indexes. The index must be a regular file up to 8 MiB. Refresh it after replacing audio.

```json
{"Artist/Album/01 Song title.flac":{"seconds":214,"size":25442631,"mtimeMs":1700000000000,"explicitStatus":"explicit"}}
```

The optional `explicitStatus` can be `explicit` or `clean`. Leave unknown
ratings out. Like duration, the rating is ignored when the file changes.

For recordings with a presenter already on the track, add the album names to
`djBehaviour.protectedIntroAlbums` via the admin settings API. With
`djTalkOnlyBetweenTracks` enabled, scheduled speech waits for an unprotected
opening. A track introduction can still air over a confirmed bed. A handoff
that would speak over a protected opening expires at the boundary. Manual
operator actions remain available.

## Install

1. Copy this folder to `state/router/plugins/folder/`. With the CLI, `subwave source add docs/examples/sources/folder` does it, and the Rescan in step 3 too. By hand, copy as root, since that folder belongs to root (plugin code must not be able to rewrite a plugin): `sudo cp -r docs/examples/sources/folder state/router/plugins/`.
2. Mount your music into the router container, read-only — in `docker-compose.yml`, under the `router` service:

   ```yaml
   volumes:
     - ${STATE_DIR:-./state}/router:/var/sub-wave-router
     - /path/to/your/music:/music:ro
   ```

   then `docker compose up -d router`.
3. Admin → Music source → *Don't see your server?* → **Rescan plugins**, choose the **Music folder** card, set *Folder* to `/music`, then **Switch to Music folder…**.

## Check it

```bash
npm --prefix router run conformance -- docs/examples/sources/folder --config path=/path/to/your/music
```

The router's own test suite runs exactly this against a generated folder.
