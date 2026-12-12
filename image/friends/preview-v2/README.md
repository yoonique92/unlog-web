# LogsFriends preview assets

Original, unmodified 1254×1254 RGBA PNGs. Preview-only assets; do not modify member or day-pillar mapping.

| Sample friend | PNG |
| --- | --- |
| 푸름 | pureum-cow.png |
| 해나 | haena-horse.png |
| 토리 | tori-dog.png |
| 은결 | eungyeol-snake.png |
| 하람 | haram-hamster.png |

The fiveElementSampleFriends array in components/friends/FriendsWorld.tsx is the shared reference. When changing an asset, update its path and recalculate previewGardenStyle using the new alpha bounds to preserve the visible height and foot position. Existing member assets are not changed.
