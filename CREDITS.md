# Music credits

All tracks are free to use. CC BY tracks require attribution, which the game shows in the main menu ("Музыка") and which is repeated here. Files in `music/` are re-encoded (MP3, 80 kbps, loudness-normalized); no other changes.

| Where | Track | Author | License | Source |
|---|---|---|---|---|
| Hideout | Equatorial Complex | Kevin MacLeod (incompetech.com) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://incompetech.com/music/royalty-free/index.html?isrc=USUAN2300008 |
| Outskirts, prologue | Wind | Alexandr Zhelanov, https://soundcloud.com/alexandr-zhelanov | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) | https://opengameart.org/content/post-apocalypse-more-music-inside |
| Industrial zone | Insistent | yd | CC0 | https://opengameart.org/content/insistent-background-loop |
| Rail station | Station | Alexandr Zhelanov, https://soundcloud.com/alexandr-zhelanov | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) | https://opengameart.org/content/post-apocalypse-more-music-inside |
| City | Dirt City | Alexandr Zhelanov, https://soundcloud.com/alexandr-zhelanov | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) | https://opengameart.org/content/post-apocalypse-more-music-inside |
| Mall | Apocalyptic Loop I | RUOK, https://ruok2000.itch.io/ | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://opengameart.org/content/ruok-apocalyptic-loopstracks |
| Port | Space Graveyard | TinyWorlds | CC0 | https://opengameart.org/content/space-graveyard-ambient-track |
| Military base | Stay the Course | Kevin MacLeod (incompetech.com) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://incompetech.filmmusic.io/song/5048-stay-the-course |
| Special missions (`music/m-*.mp3`, cut by `tools/cut_music.sh`) | 8 tracks | Generated with Google Gemini (AI) | Google claims no ownership: https://policies.google.com/terms | Gemini app |

# Sound effects credits

Recordings are cut, level-matched and packed as MP3 into `src/sfx-data.js` by `tools/cut_sfx.py`. The game shows these credits in the main menu ("Музыка и звуки").

| What | Pack | Author | License | Source |
|---|---|---|---|---|
| Gunshots (AK-47, SKS, Mosin, Bersa, Walther PPQ, Carl Gustav M45, Benelli Nova, Charles Daly shotgun, AR-15, M1911, Marlin 1894) | The Free Firearm Sound Library | Ben Jaszczak et al. | CC0 | https://opengameart.org/content/the-free-firearm-sound-library |
| Rifle reload | Gun reload sounds | SpringySpringo | CC0 | https://opengameart.org/content/gun-reload-sounds |
| Pistol reload | Handgun reload sound effect | zer0_sol | CC0 | https://opengameart.org/content/handgun-reload-sound-effect |
| Shotgun shells, rack | Shotgun reload sound effects | zer0_sol | CC0 | https://opengameart.org/content/shotgun-reload-sound-effects |
| Bullet impacts, dry trigger | 100 CC0 SFX | rubberduck | CC0 | https://opengameart.org/content/100-cc0-sfx |
| Explosion layer | 25 CC0 bang / firework SFX | rubberduck | CC0 | https://opengameart.org/content/25-cc0-bang-firework-sfx |
| Shell casings, shotgun pump | Real Foley SFX: "Sound effects by DailySounds (dailysounds.org)" | DailySounds | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://opengameart.org/content/real-foley-sfx-20-recorded-sounds |
| Explosion | 2 High Quality Explosions | Michel Baradari | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) | https://opengameart.org/content/2-high-quality-explosions |
| Close thunder | Thunder, Very Close, Rain, 01.wav | InspectorJ (www.jshaw.co.uk) | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) | https://opengameart.org/content/thunder-very-close-rain-01 |
| Distant thunder | Rain, long thunder | opengameart.org | CC0 | https://opengameart.org/content/rain-long-thunder |
| Siren in «Плен» (one wail, looped, `tools/cut_siren.py`) | Air Raid Siren Alarm | Poligonstudio | CC0 | https://freesound.org/s/412171/ |

## Sound range (`src/range-data.js`, test only)

Variants to choose from, built by `tools/range_sfx.py`. Gun variants А and Б: The Free Firearm Sound Library (CC0, see above). The rest are CC0 recordings from freesound.org: aust_paul (#30932); kevinkace (#66780); EchoCinematics (#132901); haydensayshi123 (#138680); duesto (#156073); AnthonyChan0 (#159710); deleted_user_2104797 (#164472, #325274); gattoangus (#217805); Stereo Surgeon (#262516); worthahep88 (#319222, #319229); dslrguide (#321478); qubodup (#332058); mickyman5000 (#340495); aerror (#350750); wilhellboy (#351371); Pól (#385938); morganpurkis (#390663); deleted_user_6479820 (#394099); janbezouska (#399183); u1769092 (#423301); jackthemurray (#429402); NeoSpica (#434146); Deathscyp (#443293); bananplyte (#452155); leonelmail (#504626); danlucaz (#517744); SciFiSounds (#529925); Sheyvan (#569723); dichardson (#570977); craigsmith (#675833); discofield (#711656); Sadiquecat (#739466); serøutōnin--deprivəd (#855841, #855842, #855843, #882745); SignatureSoundsOrg (#876004, #876005); harrisonlace (#886465).

The game's gunshots (`src/sfx-guns.js`, built by `tools/sfx_guns.py`) are this same variant; silenced shots, hits on bodies and objects and passing bullets are the range's variants А.

Variant «Sonniss» (`src/range-tark.js`, built by `tools/range_tark.py`): the same library plus freesound.org recordings.

| Gun | Recording | Author | License | Source |
|---|---|---|---|---|
| AK-74M, AKS-74U, RPK | AK-74U | duesto | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) | https://freesound.org/people/duesto/sounds/157900/ |
| M16A4 | Real M16 (shot) | Carmelomike | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://freesound.org/people/Carmelomike/sounds/255217/ |
| UMP-45 | Real Colt 45 M1911 (shot) | Carmelomike | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://freesound.org/people/Carmelomike/sounds/255216/ |
| PKM | Maxim Russian machinegun | poissonmort | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://freesound.org/people/poissonmort/sounds/160773/ |

CC0: vabadus (#151071); AnthonyChan0 (#159710); Franki-01234 (#201670, #201671); AugustSandberg (#231243); straget (#410551, #410552); michorvath (#427597); Resaural (#541164); Kobrakon47 (#569309); SignatureSoundsOrg (#876002, #876005).

Silencers and body hits in the range (`src/range-extra.js`, built by `tools/range_extra.py`), CC0 except two:

| Sound | Recording | Author | License | Source |
|---|---|---|---|---|
| Wet layer of body hits | Blood Hits 1 (cut, filtered) | WillHiccups | [CC BY](https://creativecommons.org/licenses/by/3.0/) | https://freesound.org/people/WillHiccups/sounds/104042/ |
| Body of heavy hits | Heavy Impacts (cut, filtered) | RICHERlandTV | [CC BY](https://creativecommons.org/licenses/by/4.0/) | https://freesound.org/people/RICHERlandTV/sounds/232358/ |

CC0: qubodup (#182815), Clutvh (#627087), DSPena (#241950), BarryTheWhite (#396345), u1769092 (#423301), qdo (#528732).

Most gunshots of variant «Sonniss» and silencer variant В (`src/range-sonniss.js`, built by `tools/range_sonniss.py`): short processed shots made from the free [Sonniss GDC Game Audio Bundles](https://sonniss.com/gameaudiogdc) 2016, 2020 and 2024 (FLYSOUND, Pole Position Production, Dramatic Cat), royalty-free [licence](https://sonniss.com/gdc-bundle-license). They are part of the game: do not extract or reuse them as separate sounds.

# Voice

Ded's radio lines in the prologue (`voice/`) are AI-generated speech: Gemini 3.8 Flash TTS in Google AI Studio, voice "Milo". The radio effect is added by `tools/radio_voice.py`.

# Font

Handwritten captions in the photo album (`img/album/caveat.woff2`): Caveat, © 2014 The Caveat Project Authors, [SIL Open Font License 1.1](https://openfontlicense.org), https://github.com/googlefonts/caveat
