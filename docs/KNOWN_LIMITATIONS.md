# Known limitations

- **Positions are where the player stood when using the ability**, from the GRID ability supplement. The landing spot is not recorded, so a thrown or wall-mounted item can sit some distance away. Utility that is later moved, picked up or destroyed is not tracked.
- **Aim cones are inferred** from the player's view direction at the moment of use, averaged over the cluster. They show roughly where the utility went, not a measured landing spot.
- **Grid references are ours.** A1 to H8 is a neutral grid over the outline, not official callouts.
- **Advice in the match brief is a fixed rule per ability.** It is not learned from results and has not been reviewed by a professional coach.
- **Clustering radius is fixed at 5 m.** Two setups closer than that may merge; one setup with slightly varied placement may split.
- **Placeable sentinel utility only.** Smokes, most flashes and other utility are not mapped. Vyse's Arc Rose is, because it is placed in advance.
- **Player filter is often a single name.** These abilities belong to sentinel agents, usually one player per team.
- **The most repeated setup is a pair.** Larger combinations are not searched.
- **N counts every defence round on the map,** including games where the team did not pick that agent, so a habit tied to one agent can look rarer than it is.
- **No timing.** Utility placed before the round and utility used in a retake count the same.
- **Defence only.** Attack-side tendencies are not analysed.
- **Map outlines are approximate.** They are drawn from where players used abilities, so rarely used areas may be missing. No official map art is used.
- **Coverage is limited to the hackathon dataset.** Results reflect only the series in that release.
- **No public real-data version.** The GRID licence does not allow redistributing the data. It does allow showing results in hackathon demos, but this project keeps its public site and repository synthetic, so the real-data view runs locally.
- **No Operator profiler.** The brief offers it as a separate blueprint; this project covers utility placement.
