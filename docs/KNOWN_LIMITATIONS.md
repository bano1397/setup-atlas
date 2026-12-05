# Known limitations

- **Positions are where the caster stood when using the ability**, from the GRID ability supplement. The landing spot is not recorded, so a thrown or wall-mounted item can sit some distance away. Utility that is later moved, picked up or destroyed is not tracked.
- **Aim cones are inferred** from the caster's view direction at the moment of use, averaged over the cluster. They show roughly where the utility went, not a measured landing spot.
- **Demo evidence rows list all five demo players** per round; in real data each row lists only the players who placed that utility.
- **Clustering radius is fixed at 5 m.** Two setups closer than that may merge; one setup with slightly varied placement may split.
- **The "maps" count is games.** "Across 7 maps" means 7 games played on that map, as recorded in GRID.
- **Placeable sentinel utility only.** Smokes, flashes and other utility are not mapped yet.
- **Player filter is often a single name.** These abilities belong to sentinel agents, usually one player per team.
- **The most repeated setup is a pair.** Larger combinations are not searched.
- **Defence only.** Attack-side tendencies are not analysed.
- **Map outlines are approximate.** They are drawn from where players stood, so areas nobody visited do not appear. No official map art is used.
- **Coverage is limited to the hackathon dataset.** Results reflect only the series in that release.
- **No hosted version.** The GRID licence does not allow publishing derived results, so the real-data view runs locally. The public repo runs on synthetic demo data.
- **Not built yet:** the Op Watch tab and the printable scouting sheet from the original plan.
