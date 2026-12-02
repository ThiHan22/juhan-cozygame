# Character emotions

Each character has 12 independently illustrated portrait expressions. The keys are neutral, happy, laughing, excited, surprised, thinking, worried, sad, embarrassed, tired, angry and in-love. `CharacterAssets.portrait` resolves their paths in each character's emotion folder. Selection cards, dialogue and the sink use the same portrait manifest.

`Feelings` keeps one temporary reaction per character. A reaction expires into neutral, or into tired at low energy. A sleeping character displays a tired portrait and uses a separate closed-eye face on the bed. Wrong tools use thinking, chores use happy, discoveries and rare catches use excited, and a bite uses surprised. A meal fallback uses worried. The opening uses in-love for its wedding and dream scenes. The remaining moods are available to the preview and future dialogue.

A spoken line can retain its portrait for its full display time even as the world reaction fades. The full-body pose comes from activity and can continue independently of portrait changes. Front world views share the original art for the common expressions and use related face layers for several reactions. Rear views retain their rear silhouette. Temporary expressions and gesture frames are presentation state and are reconstructed from persistent activities after load.
