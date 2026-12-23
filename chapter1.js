// STYLE, Part One, chapter one: "The half". Seven scenes, both lives.
// mood: how she dances tonight. up = how high her free arms go (degrees), soft = how round, back = how far her head falls back. sore = how much the foot gives, 0 to 1
// words: [who, line, shot]. No who means it is inside her head. A shot stays until the next one changes it.
// shot: { at: place (0 stage, 1 bank, 2 street), snow, her/luca/teo/ilse/bird/dov/wren: [x, pose, turn, extra], cam: [x, y, metres high, orbit, tilt] }
const CHAPTER1 = {
  name: 'The half', scenes: [
    { name: 'The half', mood: { up: -16, soft: 10 }, sore: .35, world: 0, flip: 'none', film: false, bare: true,
      stage: [[['light', .5, 1.86]], [['light', .72, 1.32, { by: ['tN', 'tF'] }]], [['hips', .05, .6]], [['light', -.78, 1.05, { hold: 1, by: ['tN', 'tF'] }]], [['turn', .1, 1]], [['light', 1.9, 2.4]]],
      open: [
        ['', 'Thirty-five minutes to curtain. They call it the half. Nobody has ever explained the missing five.', { at: 0, her: [0, 'tie', -20], cam: [.1, .95, 2.5, .35, .04] }],
        ['', 'Ribbon flat against the inside of the ankle. Knot tucked where no one in the house can see it.', { cam: [.22, .30, 1.1, .25, .10] }],
        ['', 'Two stitches through the knot. A knot is only a promise.'],
        ['Ilse', 'You\u2019re sold out again.', { ilse: [-1.35, 'fold', 10], cam: [-.55, 1.05, 2.5, .30, .03] }],
        ['Style', 'Good.'],
        ['Ilse', 'How is the foot?'],
        ['Style', 'It\u2019s a foot.', { her: [0, 'stand', -35], ilse: null, cam: [.02, 1.55, 1.05, .2, .02] }],
        ['', 'It has been hot since Tuesday. One small coin of heat, in the middle, where the bone is.'],
        ['', 'Empty stage. Work light. My favorite room in the world, before anyone has paid to be in it.', { her: [0, 'stand', 0], cam: [.2, 1.25, 3.6, -.45, .03] }]],
      mid: ['My hand first. Drag it to the light, then press Go.', 'Now a foot. Drag it up there. Or tap the light, and I\u2019ll find my own way.', 'Pli\u00e9. Take my hips and sink. You\u2019re asking the knees a question. Wait for the answer.', 'One leg long behind me, into the light. Then hold Go down until the ring closes.', 'Turn. Slide the arrow on the floor under me, then Go.', 'Now the big one. Pull my hips up and away, reach, and let me leave.'],
      close: [
        ['Luca', 'You started without me.', { her: [.1, 'stand', -10], luca: [1.0, 'stand', 34], cam: [.55, 1.35, 2.3, -.15, .02] }],
        ['Style', 'I always start without you.'],
        ['Luca', 'Hands.'],
        ['', 'Every night for nine years he has warmed my hands between his before we go on. His are colder. We have never once discussed it.', { her: [.14, 'give', 0], luca: [.80, 'warm', 0], cam: [.47, 1.13, 1.0, -.16, .16, 1] }],
        ['Stage manager', 'Places, please. Places.', { cam: [.46, 1.35, 3.0, -.3, .03] }]] },

    { name: 'Places', mood: { up: 0, soft: 4 }, sore: .2, world: 0, flip: 'none',
      stage: [[['who', 1.15, 'high']], [['light', 2.0, 1.95], ['who', 2.75, 'lunge']], [['turn', 3.4, 2]], [['light', 4.9, 2.45]], [['life', 1], ['who', 6.9, 'guard']], [['desk', 8.8, 0]], [['who', 10.9, 'lunge']], [['who', 12.7, 'guard'], ['who', 13.6, 'high']], [['light', 15.2, 2.4]], [['life', 0], ['who', 17.0, 'passe'], ['light', 17.5, 1.95]], [['light', 19.2, 2.5]], [['who', 20.6, 'high'], ['who', 21.2, 'back']]],
      open: [
        ['', 'The curtain goes up like someone breathing in.', { at: 0, her: [0, 'ready', 0], cam: [.1, 1.3, 3.4, -.55, .02] }],
        ['', 'Two thousand people. I can\u2019t see one of them. That\u2019s the kindest thing about the light.', { cam: [.02, 1.55, 1.1, .35, 0] }],
        ['', 'There are twenty-four girls behind me who would die for this, and they don\u2019t know yet that it\u2019s an offer.']],
      mid: ['Everyone here is part of it. Touch her hand and she wakes.', 'Two things at once. An arm for the light, a leg for her. Or one after the other. The music waits for me.', 'Two turns. Finish the phrase.', 'Leap.', 'This isn\u2019t the stage. Marble. Boots. There\u2019s a man in a suit, and my foot already knows. Drag it through him.', 'A desk. Pull my hips up and over, like a grand jet\u00e9 with somewhere to be.', 'Same count as the girls. Two, three, and touch.', 'Two more. I have never done this. I know every step.', 'Somebody laughed. In here. I know that laugh. Up, and I\u2019ll see him.', 'No. The floor\u2019s red again. She\u2019s waiting for my hand. Count, Style.', 'It\u2019s still the same eight bars. Again. Higher.', 'Finish it. Smile. Nobody saw me go.'],
      close: [
        ['', 'I was gone for the length of a robbery. I fought four men. I climbed a desk.', { at: 0, her: [0, 'spent', -20], cam: [.05, 1.4, 1.6, .3, .02] }],
        ['', 'A leap is four fifths of a second. I\u2019ve had it measured. You can\u2019t go anywhere in four fifths of a second.'],
        ['Luca', 'You all right?', { luca: [-.85, 'stand', 34], cam: [-.35, 1.4, 2.2, .2, .02] }],
        ['Style', 'Was I late?'],
        ['Luca', 'No. You were smiling.'],
        ['', 'He said it like he\u2019d found a crack in a cup.', { luca: null, her: [0, 'stand', -30], cam: [.02, 1.56, .95, .15, 0] }]] },

    { name: 'His hands', mood: { up: -6, soft: 14, back: .06 }, sore: .45, world: 0, flip: 'none', stay: 9,
      stage: [[['light', .5, 1.9]], [['hand', 1.5, 4]], [['light', -.05, 1.42]], [['hips', 1.2, .58]], [['light', 2.3, 2.42]], [['life', 1], ['who', 4.8, 'guard']], [['desk', 6.7, 1]], [['civ', 8.6, 0]], [['who', 10.3, 'guard'], ['who', 11.2, 'lunge']], [['desk', 12.9, 1], ['take', 12.9, 1.0, 'bag']], [['light', 14.9, 2.4]], [['life', 0], ['hand', 17.0, 2]], [['light', 15.45, 1.42, { hold: 1.2 }]], [['light', 18.0, 2.45]], [['turn', 19.6, 2]]],
      open: [
        ['', 'The pas de deux. People think it\u2019s about love. It\u2019s about weight.', { at: 0, her: [0, 'ready', 0], luca: [1.5, 'offer', 0], cam: [.75, 1.2, 2.9, -.35, .03] }],
        ['Luca', 'Breathe with me. In for two.', { cam: [1.42, 1.54, 1.2, -.45, .01] }],
        ['', 'He has dropped me exactly once. We were twenty. He sat outside my hospital room for two days and wouldn\u2019t come in.'],
        ['', 'I have never told him it was my fault.', { cam: [.0, 1.55, 1.05, .3, .01] }]],
      mid: ['Arm first. Let him see it coming.', 'His hand is out. Take it.', 'One leg long behind me, into the light. He has me. I can lean further than I\u2019d dare alone.', ['Luca', 'Down. I\u2019ve got you. Further.'], 'Now up and away. Give him the weight. All of it.', ['Teo', 'There. Down you come. One at the vault door, he hasn\u2019t seen us.'], 'Those weren\u2019t Luca\u2019s hands. Over the desk. Think later.', 'She\u2019s only here to pay something in. Turn around her. Gently.', 'Two at the vault. One arm for him, one leg for him. It\u2019s a pas de trois.', ['Teo', 'That\u2019s it. That\u2019s the bag. On the desk, Style. Take it.'], ['Teo', 'Now go. Jump, go, I\u2019m right behind you.'], 'Red curtain. Violins. His hand is out, as if I\u2019d never left. Take it.', ['Luca', 'Hold it there. Let them look.'], 'Once more, up. My hands smell of somebody else\u2019s money.', 'Two turns. Let go of all of it.'],
      close: [
        ['Luca', 'You went heavy.', { at: 0, her: [.0, 'lean', 0], luca: [.56, 'hold', 0], cam: [.25, 1.45, 1.35, .15, .02] }],
        ['Style', 'I\u2019m tired.'],
        ['Luca', 'No. Tired is a sack. You went heavy like somebody was catching you, and it wasn\u2019t me.'],
        ['', 'I counted the mints in the dish by the prompt desk. There were eleven.', { cam: [.0, 1.5, 1.0, .5, 0], luca: null, her: [0, 'stand', -20] }],
        ['Stage manager', 'That\u2019s the interval. Twenty minutes, everybody.']] },

    { name: 'Take me home', world: 1, flip: 'none', stay: 2,
      // the way out: a guard, a desk, a stranger, a guard, the bag, a gunman to throw it at, two guards, and a shutter coming down
      stage: [[['who', 2.0, 'guard']], [['desk', 3.9, 0]], [['civ', 5.9, 0]], [['who', 7.7, 'guard']], [['desk', 9.7, 1], ['take', 9.7, 1.0, 'bag']], [['who', 13.2, 'offer', 1]], [['who', 15.0, 'lunge'], ['who', 16.3, 'guard']], [['gate', 18.4], ['exit', 20.4]]],
      open: [
        ['', 'I was seventeen. It snowed.', { at: 2, snow: 1, her: [.95, 'cold', -25], teo: [-.1, 'pockets', 34], cam: [.45, 1.15, 3.2, -.28, .02] }],
        ['Teo', 'You\u2019ve got eleven minutes. Go in, be weird about your shoes, be brilliant.', { cam: [-.04, 1.52, 1.2, .18, .01] }],
        ['', 'My brother drove me to every class for six years. He slept in the car with his feet out of the window.'],
        ['Style', 'Don\u2019t wait. I\u2019ll be hours.', { cam: [.9, 1.5, 1.15, .3, .01] }],
        ['Teo', 'Dance like you\u2019re stealing it.', { cam: [-.04, 1.52, 1.2, .18, .01] }],
        ['', 'I got out. I went in. One place, two hundred girls. It was mine by six o\u2019clock.', { teo: null, her: [1.5, 'reach', 0], cam: [1.2, 1.3, 3.2, .3, .03] }],
        ['', 'That\u2019s how it goes. That\u2019s how it went. But I shut my eyes at the interval, and there\u2019s the snow, and there\u2019s the car.', { cam: [-.55, 1.35, 4.2, -.12, .03] }],
        ['', 'And I hear myself say something I never said.', { teo: [-.1, 'pockets', 34], her: [.95, 'cold', -25], cam: [.9, 1.52, 1.0, .25, 0] }],
        ['Style', 'Forget the audition. Take me home.'],
        ['Teo', 'Hey. Boots. You asleep?', { at: 1, snow: 0, her: [0, 'stand', 0], teo: [-.75, 'pockets', 34], cam: [-.35, 1.45, 2.0, .2, .02] }],
        ['', 'Marble. Lamplight. My boots. He\u2019s thirty-four, and he has one gray hair he\u2019s very proud of.', { cam: [-.72, 1.54, 1.05, .2, .01] }],
        ['Teo', 'You\u2019re counting out loud again. Five, six, seven, eight.', { cam: [-.35, 1.45, 2.0, .2, .02] }],
        ['Style', 'I\u2019m not.'],
        ['Teo', 'Every job. Bird thinks it\u2019s a prayer.']],
      mid: ['A guard. Drag a foot or a fist right through him. Or tap him, and I\u2019ll choose.', 'A desk between me and the way out. Pull my hips up and over.', 'She only works here. Go around her. Slide the arrow, and turn.', 'This one winds up first. Put a hand on his fist and he\u2019s open.', ['Teo', 'The bag. On the desk. Pick it up, Style, it won\u2019t bite.'], 'He aims before he fires. And I\u2019m holding something heavy. Pull my hand back at him and let go.', 'Two. You don\u2019t beat a room. You find out what it was already going to do.', ['Teo', 'Shutter! Style, the shutter!']],
      close: [
        ['Teo', 'Where did you learn to land like that?', { at: 1, her: [0, 'stand', -20], teo: [-.8, 'pockets', 34], cam: [-.4, 1.4, 2.1, .25, .02] }],
        ['Style', 'Like what?'],
        ['Teo', 'Like you\u2019re putting down something that belongs to somebody else.', { cam: [-.78, 1.54, 1.05, .2, .01] }],
        ['', 'He laughs through his nose. It\u2019s the worst laugh in the world. I would rob every bank there is to stand next to it.', { teo: [-.6, 'laugh', 34], cam: [-.3, 1.45, 1.7, .1, .02] }],
        ['', 'And then the bell. Five minutes to the second act.', { at: 0, teo: null, her: [0, 'tie', -10], cam: [.05, 1.0, 2.4, .5, .03] }]] },

    { name: 'On purpose', mood: { up: 12, soft: 0 }, sore: .8, world: 0, flip: 'none',
      stage: [[['light', 1.7, 2.4]], [['who', 3.0, 'high']], [['light', 4.7, 2.5]], [['life', 1], ['civ', 6.5, 0]], [['who', 8.3, 'guard']], [['desk', 10.2, 1]], [['who', 13.3, 'offer', 1]], [['who', 14.9, 'guard']], [['light', 16.6, 2.4]], [['life', 0], ['light', 15.9, 1.1, { hold: 1 }]], [['who', 20.1, 'offer', 1]], [['turn', 21.3, 3]], [['light', 23.1, 2.55]]],
      open: [
        ['', 'I\u2019ve worked it out. It isn\u2019t the turns. It isn\u2019t the balances. It\u2019s when I leave the ground. I go up in one life and come down in the other, and I stay until it\u2019s done.', { at: 0, her: [0, 'stand', -30], cam: [.02, 1.55, 1.05, .25, .01] }],
        ['Ilse', 'There is a new step in your variation.', { ilse: [-1.3, 'fold', 10], cam: [-.55, 1.15, 2.6, .3, .03] }],
        ['Style', 'Is there?'],
        ['Ilse', 'There are three. They are all the same step.'],
        ['', 'She looked at my foot for as long as you\u2019d look at a clock.', { cam: [.18, .28, .95, .3, .08] }]],
      mid: ['Hello? Anyone?', 'Bow to her. Touch her hand. Be a person for four counts.', 'Now. Up. And this time I\u2019m going on purpose.', 'There. He\u2019s eating a sandwich on the job. He\u2019s telling them a story. Around her, quietly.', 'He\u2019ll shout if I let him. So I won\u2019t let him.', 'I put a hand on the desk and I feel nothing in my foot. Nothing at all. Over.', 'He aims before he fires. Hips under it, or go over.', 'Last one. Teo\u2019s doing the voices. I want to hear the end.', 'Not yet. Not yet. One more second. Oh, the light.', 'Hold still. Balance. There it is, there\u2019s the foot. It shouts. Nobody can hear it but me.', 'Roses, already. They throw them straight at your heart. Under them, or over.', 'I missed the end of the story. Three. Give them three. They love three.', 'Higher. Nobody has ever stopped a dancer for jumping higher.'],
      close: [
        ['', 'The heat has an edge now. A coin has an edge.', { at: 0, her: [0, 'tie', -20], cam: [.2, .32, 1.1, .3, .08] }],
        ['', 'I\u2019ve hurt like this for a role. I\u2019ve hurt like this for a review.'],
        ['', 'It\u2019s embarrassing, how much easier it is to do it for him.', { her: [0, 'spent', -20], cam: [.03, 1.42, 1.15, .2, .01] }]] },

    { name: 'Eight counts', mood: { up: 10, soft: 4 }, sore: .5, world: 1, flip: 'none', stay: 2,
      stage: [[['who', 1.9, 'guard'], ['who', 2.9, 'high', { tough: 1.35 }]], [['desk', 4.9, 1]], [['who', 8.2, 'offer', 1]], [['civ', 9.9, 1]], [['light', 11.6, 2.35], ['who', 12.6, 'guard']], [['life', 0], ['who', 14.4, 'high'], ['light', 15.0, 1.9]], [['turn', 15.8, 2]], [['who', 17.2, 'lunge']], [['light', 18.9, 2.45]], [['life', 1], ['desk', 20.9, 0]], [['light', 22.6, 2.4]], [['gate', 24.6]], [['who', 25.8, 'guard'], ['who', 26.7, 'lunge', { tough: 1.4 }], ['who', 27.6, 'high', { tough: 1.8 }], ['exit', 29.4]]],
      open: [
        ['Dov', 'There\u2019s six of them. Why are there six of them?', { at: 1, her: [0, 'stand', 0], dov: [-1.0, 'fold', 34], teo: [.85, 'pockets', 34], cam: [-.05, 1.35, 2.9, .15, .03] }],
        ['Teo', 'Somebody\u2019s having a birthday.', { cam: [.82, 1.54, 1.1, -.2, .01] }],
        ['', 'Dov freezes when it\u2019s loud. So I stay on his left, where he can see my hand.', { cam: [-.5, 1.45, 1.8, -.2, .02] }],
        ['', 'I\u2019ll tell you something I have never told them. Every time we do this, I think: what if, at the end, somebody clapped?', { dov: null, teo: null, cam: [.02, 1.56, 1.0, .2, 0] }],
        ['', 'I don\u2019t want the money. I want a room on its feet for something I made.'],
        ['', 'Five. Six. Seven. Eight.', { her: [0, 'fight', 0], cam: [.05, 1.25, 2.3, -.3, .02] }]],
      mid: ['The first one\u2019s mine. Hips, then shoulder, then the foot. It\u2019s a phrase. Finish it.', 'Over the desk. Hips up, and let the legs think of something.', 'He aims before he fires. Drop my hips under it, or go over.', 'He came in to pay a gas bill. Turn around him. Mind his hat.', 'Use the leap. Come down with a foot already in the sentence.', 'They\u2019re clapping. Oh, they\u2019re clapping. Take her hand. Reach.', 'Two turns, for whoever\u2019s up there in the dark.', 'Wake her too. Everyone should be awake for this.', 'Up. Let them see all of it.', ['Teo', 'Style! Where did you go? Over here! Hand on the desk, and over!'], ['Teo', 'You didn\u2019t need to jump that one. Show-off.'], 'They\u2019re shutting us in. Hips to the floor, and under.', 'The door\u2019s right there. Three, and they\u2019re all on the wrong beat. One at a time. Block, turn, answer.'],
      close: [
        ['', 'It was so quiet afterwards.', { sound: 'heart', at: 1, her: [0, 'spent', -10], cam: [.1, 1.3, 3.2, -.45, .03] }],
        ['', 'I was standing with my arms open. I was waiting for something. I didn\u2019t know what.', { her: [0, 'open', -10], cam: [.05, 1.4, 2.1, .2, .01] }],
        ['Teo', 'Style. What are you doing?', { teo: [-1.0, 'pockets', 34], cam: [-.45, 1.4, 2.2, .1, .02] }],
        ['', 'He was rubbing his chest, just here, with the flat of his hand. He stopped when he saw me look.', { sound: 'heart', teo: [-.8, 'chest', 34], cam: [-.76, 1.46, 1.15, .2, .01] }]] },

    { name: 'Four fifths of a second', mood: { up: 22, soft: -4, back: .12 }, sore: 1, world: 0, flip: 'none', stay: 4,
      stage: [[['light', .5, 1.88]], [['light', 2.2, 2.4]], [['who', 3.9, 'high'], ['who', 4.6, 'lunge']], [['light', 6.4, 2.45]], [['life', 1], ['who', 8.4, 'guard']], [['desk', 10.2, 0]], [['who', 12.2, 'guard'], ['who', 13.0, 'lunge']], [['light', 14.9, 2.4]], [['life', 0], ['hand', 17.2, 1]], [['light', 18.4, 2.5]], [['turn', 19.6, 3]], [['light', 21.3, 2.45]], [['life', 1], ['who', 23.3, 'guard'], ['who', 24.6, 'lunge']], [['light', 26.4, 2.4]], [['life', 0], ['who', 28.2, 'high'], ['who', 29.5, 'passe'], ['who', 30.8, 'high']]],
      open: [
        ['', 'The finale. Everyone on. The floor shakes with it.', { at: 0, her: [0, 'ready', 0], luca: [-1.1, 'stand', 34], cam: [-.3, 1.2, 3.4, .5, .03] }],
        ['Luca', 'Style. Whatever you\u2019re doing up there.', { cam: [-1.05, 1.54, 1.1, .2, .01] }],
        ['Style', 'I\u2019m jumping, Luca.'],
        ['Luca', 'Come down after. That\u2019s all. Come down after.'],
        ['', 'I don\u2019t want to look in through the window any more. I want to be let in.', { luca: null, cam: [.02, 1.56, .95, .15, 0] }]],
      mid: ['Slowly. One hand. The room\u2019s listening.', 'Now. Leave the ground.', 'Everyone who\u2019s here, touch them. It\u2019s the same step. It was always the same step.', 'And this time, stay.', 'I\u2019m in. Marble, lamplight. Tonight we do all of it.', 'Over. I don\u2019t even look for the edge any more.', 'Two. Left hand, right foot. Finale.', 'He\u2019s shouting something. I\u2019m already in the air.', 'Somebody\u2019s hand. I don\u2019t look to see whose.', ['Luca', 'I\u2019ve got you.'], 'Three. For him. For the other one too.', 'All of it. All of me. Go.', 'The last door. Two men and eleven minutes.', 'He\u2019s there, he\u2019s holding it open. One more, Style.', 'Finish. For both of them.'],
      close: [
        ['', 'And the room erupted.', { sound: 'house', at: 0, her: [0, 'open', -10], cam: [.05, 1.25, 3.6, -.4, .02] }],
        ['', 'Two thousand people on their feet. I watched their hands. It looked like weather through a window.', { cam: [.02, 1.45, 1.5, .25, 0] }],
        ['', 'I bowed. Third balcony first, then the stalls.', { her: [0, 'bow', -10], cam: [.1, 1.1, 2.4, .35, .03] }],
        ['', 'In another room a woman with my hands was standing with her arms open, and nobody was clapping, and he was right there beside her.', { at: 1, her: [0, 'open', -10], teo: [-.9, 'pockets', 34], cam: [-.35, 1.35, 2.7, -.2, .02] }],
        ['Luca', 'Who\u2019s Teo?', { at: 0, teo: null, her: [0, 'spent', -20], luca: [-.8, 'stand', 34], cam: [-.35, 1.4, 2.1, .2, .02] }],
        ['Luca', 'In the last lift. You said, Teo, don\u2019t let go.', { cam: [-.78, 1.54, 1.1, .2, .01] }],
        ['', 'I looked at my shoes. There was something in my hand.', { luca: null, her: [0, 'palm', -25], cam: [.2, 1.25, 1.15, .2, .05] }],
        ['', 'It was the shell of a sunflower seed.'],
        ['Style', 'My brother.', { at: 2, snow: 1, her: null, teo: null, cam: [.3, 1.5, 4.2, -.2, .03] }],
        ['', 'He waited ten minutes, in case I came out early. Then he drove home in the snow.'],
        ['', 'He has been dead for eleven years.', { sound: 'heart', cam: [.3, 1.9, 5.4, .1, .04] }]] }
  ]
};
// Faces, line by line: [brow (- hard, + worried), mouth (- down, + smile), eyes shut 0-1, looking down 0-1].
// A face stays until the next line that changes it.
const FACES = {
  '0o0': { her: [.1, .1, .35, 1] }, '0o1': { her: [0, .25, .3, 1] }, '0o3': { her: [.1, .5, 0, 0], ilse: [-.2, .1] }, '0o5': { her: [.2, .1], ilse: [.5, -.1] }, '0o6': { her: [-.1, .55] }, '0o7': { her: [.7, -.3, .25, 1] }, '0o8': { her: [.1, .7, 0, 0] },
  '0c0': { her: [0, .6], luca: [.1, .5] }, '0c2': { luca: [.2, .6] }, '0c3': { her: [.5, .3, .15, .8] }, '0c4': { her: [0, .3, 0, 0] },
  '1o0': { her: [.2, .3, 1, 0] }, '1o1': { her: [.3, .6, 0, 0] }, '1o2': { her: [.7, -.1] },
  '1c0': { her: [.3, .4] }, '1c1': { her: [.8, -.1] }, '1c2': { luca: [.6, 0] }, '1c3': { her: [.6, 0] }, '1c4': { luca: [.7, -.2] }, '1c5': { her: [.8, .1, 0, .8], luca: [.8, -.4] },
  '2o0': { her: [.1, .3], luca: [.1, .3] }, '2o1': { her: [.1, .3, 1, 0] }, '2o2': { her: [.6, .1, 0, 0], luca: [.2, .1] }, '2o3': { her: [1, -.4, .1, 1] },
  '2c0': { her: [.4, 0, 0, 0], luca: [.5, -.2] }, '2c1': { her: [.6, -.2, .2, .7] }, '2c2': { luca: [.9, -.5] }, '2c3': { her: [.9, -.5, .1, 1] },
  '3o0': { her: [.1, .7], teo: [0, .8] }, '3o1': { teo: [.1, 1], her: [.1, .9] }, '3o2': { teo: [.1, .7] }, '3o3': { her: [.1, .8] }, '3o4': { teo: [.1, 1] }, '3o5': { her: [.2, .5] }, '3o6': { her: [.5, 0, 1, 0] }, '3o7': { her: [1, -.3, 0, 0] }, '3o8': { her: [1, -.5] },
  '3o9': { her: [.9, .3, .3, 0], teo: [.2, .8] }, '3o10': { her: [1, .6, 0, 0], teo: [0, .7] }, '3o11': { teo: [-.1, .9] }, '3o12': { her: [.3, .8] }, '3o13': { teo: [.1, 1] },
  '3c0': { teo: [.5, .4], her: [.1, .4] }, '3c2': { teo: [.6, .2], her: [.7, 0] }, '3c3': { teo: [.1, 1, .4], her: [.8, .8] }, '3c4': { her: [1, -.5, .2, 0] },
  '4o0': { her: [-.2, .7] }, '4o1': { ilse: [-.4, -.1], her: [.2, .2] }, '4o3': { ilse: [-.5, -.2] }, '4o4': { ilse: [.5, -.5, 0, 1], her: [.5, -.1] },
  '4c0': { her: [.9, -.6, .35, 1] }, '4c1': { her: [.6, -.3, .1, .4] }, '4c2': { her: [.9, .6, .1, 0] },
  '5o0': { dov: [1, -.6], her: [-.3, .1], teo: [-.1, .3] }, '5o1': { teo: [0, .9] }, '5o2': { her: [.4, .3], dov: [1, -.4] }, '5o3': { her: [.8, .4] }, '5o4': { her: [.7, .6] }, '5o5': { her: [-.6, .1] },
  '5c0': { her: [.5, .5] }, '5c1': { her: [1, -.2] }, '5c2': { teo: [.8, -.3] }, '5c3': { teo: [.7, -.4, .3, 1], her: [1, -.6] },
  '6o0': { her: [.1, .5] }, '6o1': { luca: [.9, -.4] }, '6o2': { her: [.4, .6] }, '6o3': { luca: [1, -.3], her: [.6, .1] }, '6o4': { her: [1, .2] },
  '6c0': { her: [.4, .9] }, '6c1': { her: [.8, .3] }, '6c2': { her: [.4, .5, .6, 1] }, '6c3': { her: [1, .3, 0, 0], teo: [.5, -.2] }, '6c4': { luca: [.8, -.2], her: [.6, .1] }, '6c5': { luca: [1, -.4], her: [1, -.4] }, '6c6': { her: [1, -.5, .2, 1] },
  '6c8': { her: [.9, .1, 0, 0], teo: [.1, 1] }, '6c9': { teo: [.2, .6], her: [1, -.3] }, '6c10': { her: [1, -.8, .1, .2] }
};
CHAPTER1.scenes.forEach((s, i) => { for (const p of ['open', 'close']) (s[p] || []).forEach((l, j) => { const f = FACES[i + p[0] + j]; if (f && Array.isArray(l)) { l[2] = l[2] || null; l[3] = f } }) });
if (typeof module !== 'undefined') module.exports = CHAPTER1;
