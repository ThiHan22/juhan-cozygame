# Uncle Ben

Uncle Ben is a friendly travelling merchant who welcomes the couple and buys their surplus harvest and homemade food. The original design uses a dark olive flat cap, a round face, a brown beard and moustache, a cream shirt, a woven-pattern longyi and a warm brown apron. The supplied reference informed the outfit and shop tone. The game illustrations were drawn locally in the same warm outline palette as the couple.

`src/scenes/merchant-art.js` draws one independently anchored canvas character and reuses it in the portrait and market counter. The renderer supports front, back, left and right views, idle and smiling poses, walking with the cart, waving, talking, trading, packing up and leaving. The cart is a separate draw object with rolling wheels. Nearby greetings and conversation use the same character.

Standalone transparent illustrated keyframes for each turn, step, wave, mouth shape, handoff and full cart push are still missing. The current procedural poses provide all interactive states. The original drawing and conversation data live in the repo.

See [merchant schedule](MERCHANT_SYSTEM.md), [shop scene](SHOP_UI.md) and [animation](CHARACTER_ANIMATION.md).
