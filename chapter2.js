// STYLE, Part One, chapter two: "Eleven years". Seven scenes, both lives. The plan is in docs/CHAPTER2.md
// Same grammar as chapter one. New here: look = which rooms the two lives have tonight; ['soft', x] = one quiet landing near x; { nap: 1 } = a guard asleep on his feet
// words: [who, line, shot, faces]
const CHAPTER2 = {
  name: 'Eleven years', scenes: [
    { name: 'Eleven years', look: ['studio', 'house'], mood: { up: -10, soft: 12 }, sore: .45, world: 0, flip: 'none',
      stage: [[['light', .5, 1.88]], [['hips', .05, .6]], [['light', -.78, 1.05, { hold: 1, by: ['tN', 'tF'] }]], [['soft', 1.0]], [['turn', 1.4, 2]], [['light', 3.0, 2.4]], [['soft', 4.4]], [['light', 6.0, 2.45]], [['soft', 7.6]]],
      open: [
        ['', 'Ten in the morning. Left hand on the barre, always the same spot, where the varnish has gone soft from me.', { at: 0, her: [0, 'stand', -25], cam: [.1, 1.2, 3.0, .35, .03] }, { her: [.3, 0, .1, .7] }],
        ['', 'I said his name last night. Out loud, in the middle of a lift, with two thousand people watching.', { cam: [.02, 1.55, 1.05, .2, .01] }, { her: [.8, -.2, 0, 0] }],
        ['', 'Eleven years. I had gotten so good at not saying it.'],
        ['Luca', 'Morning.', { luca: [1.05, 'pockets', 34], cam: [.55, 1.35, 2.4, -.15, .02] }, { luca: [.6, .1], her: [.3, .1] }],
        ['Style', 'Morning.'],
        ['', 'That was all he asked. He asked it very loudly.', { cam: [1.0, 1.54, 1.1, -.2, .01] }, { luca: [.8, -.2] }],
        ['Ilse', 'Good. You are both alive. Then we will do the landings.', { luca: null, ilse: [-1.3, 'fold', 10], cam: [-.6, 1.2, 2.7, .3, .03] }, { ilse: [-.4, 0], her: [.1, .2] }],
        ['Ilse', 'I am going to close my eyes. I don\u2019t want to see you come down. I want to not hear it.', { cam: [-1.25, 1.52, 1.05, .25, .01] }, { ilse: [-.2, .1, 1, 0] }]],
      mid: ['Pli\u00e9s first, everyone. An arm to the window. Good morning, knees.', 'Down. Ask the question. Wait for the answer.', 'One leg long behind me, and stay.', ['Ilse', 'A small jump. And I don\u2019t want to hear it. The little ones are quiet all by themselves.'], 'Two turns. Look at something that isn\u2019t moving.', 'Now a big one. Up.', ['Ilse', 'That, I heard. Again. While you are in the air, point a foot at the floor. Let it get there first.'], 'He slept in the car for six years with his feet out of the window. Up.', ['Ilse', 'And once more, like snow.']],
      close: [
        ['Ilse', 'There. That one I did not hear at all.', { at: 0, her: [0, 'stand', -20], ilse: [-1.2, 'fold', 10], cam: [-.55, 1.3, 2.4, .25, .02] }, { ilse: [.1, .5, .7, 0], her: [.3, .4] }],
        ['Style', 'What did I do differently?'],
        ['Ilse', 'You came down as if somebody was asleep.', { cam: [-1.15, 1.54, 1.1, .2, .01] }, { ilse: [.5, .1, 0, 0] }],
        ['', 'Someone was. Someone is. I know the walk I just did. I have done it past men with keys on their belts.', { ilse: null, cam: [.02, 1.56, .95, .15, 0] }, { her: [.8, -.1, 0, .5] }],
        ['', 'It\u2019s snowing in a street eleven years from here, and he says, get in, you\u2019ll catch your death.', { at: 2, snow: 1, her: [.95, 'cold', -25], teo: [-.1, 'pockets', 34], cam: [.45, 1.25, 3.0, -.28, .02] }, { her: [.6, .4], teo: [.1, .9] }]] },

    { name: 'Quiet shoes', look: ['studio', 'house'], world: 1, flip: 'none', stay: 2,
      // sleepers, a desk, one man awake, the first thing they came for, a gunman, and a shutter on a clock
      stage: [[['who', 2.2, 'guard', { nap: 1 }]], [['desk', 4.2, 0]], [['who', 6.6, 'guard', { nap: 1 }]], [['soft', 8.4]], [['who', 10.6, 'guard']], [['desk', 12.6, 1], ['take', 12.6, 1.0, 'bag']], [['who', 16.0, 'offer', 1]], [['who', 18.0, 'guard', { nap: 1 }]], [['gate', 20.2], ['exit', 22.2]]],
      open: [
        ['Teo', 'You\u2019re doing the thing with your feet.', { at: 1, her: [0, 'stand', 0], teo: [-.85, 'pockets', 34], cam: [-.4, 1.4, 2.2, .2, .02] }, { teo: [0, .7], her: [.1, .3] }],
        ['Style', 'What thing?'],
        ['Teo', 'Outside, ball, heel. Like the floor owes you money and you don\u2019t want it to notice.', { cam: [-.82, 1.54, 1.1, .2, .01] }, { teo: [.1, .9] }],
        ['', 'He eats sunflower seeds. He puts the shells in my pocket. I have stopped asking why it\u2019s always my pocket.', { cam: [-.35, 1.4, 1.9, .1, .02] }, { her: [0, .6] }],
        ['Teo', 'Old man\u2019s a collector. Anything that belonged to somebody who died famous. Bird says he bought a dead woman\u2019s shoes and keeps them under glass.', null, { teo: [.2, .3] }],
        ['Style', 'What kind of shoes?', { cam: [.02, 1.55, 1.1, .2, .01] }, { her: [.6, 0] }],
        ['Teo', 'The kind you can\u2019t walk in.', { cam: [-.82, 1.54, 1.1, .2, .01] }, { teo: [.5, .2] }],
        ['Dov', 'The guards do double shifts. They\u2019re asleep. They\u2019re all asleep. Don\u2019t sneeze.', { teo: null, dov: [-.95, 'fold', 34], cam: [-.45, 1.35, 2.3, .15, .02] }, { dov: [1, -.5], her: [.1, .3] }]],
      mid: ['Asleep on his feet. A hand on his shoulder, and he can sit down properly. Or walk right by.', 'A desk. Up and over, low. High is loud.', ['Teo', 'He\u2019s got a cat at home, that one. Look at his sleeve. Be nice.'], 'The floor changes here. Little jump. Come down like snow.', 'That one\u2019s awake. All right, then.', ['Teo', 'There. On the desk. Papers, stones, everything small. Take it.'], 'He heard that. He\u2019ll aim before he fires. And I\u2019m holding something heavy.', 'One more, dreaming. Keep it that way.', ['Teo', 'Shutter\u2019s on a clock! Under, under!']],
      close: [
        ['Dov', 'I counted your steps. I got to nine and then I couldn\u2019t hear you any more.', { at: 1, her: [0, 'stand', -20], dov: [-1.0, 'fold', 34], cam: [-.45, 1.4, 2.3, .2, .02] }, { dov: [.7, .2], her: [.2, .4] }],
        ['Dov', 'I thought you\u2019d gone. Like, gone gone.', { cam: [-.95, 1.54, 1.1, .2, .01] }, { dov: [1, -.3] }],
        ['Style', 'I\u2019m right here.', { cam: [.02, 1.55, 1.1, .2, .01] }, { her: [.5, .5] }],
        ['', 'In this life it snowed, and I looked at the road, and I said: forget the audition. I have never once wondered what I was so good at that he offered to wait.', { dov: null, cam: [.02, 1.56, .95, .1, 0] }, { her: [.8, .1, 0, .5] }],
        ['Teo', 'Style. That case at the back. It\u2019s ticking.', { teo: [-.85, 'pockets', 34], cam: [-.4, 1.4, 2.1, .2, .02] }, { teo: [.6, .1], her: [.5, 0, 0, 0] }]] },

    { name: 'The white act', look: ['woods', 'house'], mood: { up: 2, soft: 16, back: .05 }, sore: .4, world: 0, flip: 'none', stay: 8,
      stage: [[['light', .5, 1.9]], [['who', 1.9, 'passe'], ['who', 3.0, 'high']], [['soft', 4.4]], [['hand', 6.0, 3]], [['light', 4.5, 1.42]], [['light', 6.9, 2.42]], [['life', 1], ['who', 9.2, 'guard', { nap: 1 }]], [['desk', 11.2, 0]], [['who', 13.3, 'guard'], ['who', 14.4, 'lunge']], [['light', 16.2, 2.4]], [['life', 0], ['who', 18.0, 'back'], ['light', 18.6, 1.9]], [['turn', 19.4, 2]], [['light', 21.0, 2.45]], [['soft', 22.6]]],
      open: [
        ['', 'The white act. Everyone in it is dead.', { at: 0, her: [0, 'ready', 0], cam: [.1, 1.3, 3.5, -.5, .02] }, { her: [.3, 0, .4, .6] }],
        ['', 'A girl who loved a man too much gets up out of her grave to meet him. The other ghosts want him danced to death by morning.', { cam: [.02, 1.55, 1.1, .3, 0] }, { her: [.6, .1, 0, 0] }],
        ['', 'So she dances for him. All night. Every time his legs go, she puts herself in the way. If she can last until the bell, he lives.'],
        ['Luca', 'You always cry in the wings before this one.', { luca: [1.1, 'stand', 34], cam: [.6, 1.4, 2.2, -.2, .02] }, { luca: [.5, .2], her: [.6, .2] }],
        ['Style', 'It\u2019s the dry ice.'],
        ['Luca', 'There\u2019s no dry ice in the wings, Style.', { cam: [1.05, 1.54, 1.1, -.2, .01] }, { luca: [.7, .1] }],
        ['', 'I used to think it was a story about forgiveness. Tonight I think it\u2019s instructions.', { luca: null, her: [0, 'ready', 0], cam: [.02, 1.56, 1.0, .15, 0] }, { her: [-.1, .2, 0, 0] }]],
      mid: ['One hand up out of the ground. Slowly. I haven\u2019t done this in a while. I\u2019ve been dead.', 'My sisters. Touch them. They wake up cold.', 'A ghost makes no sound. Small, and soft.', 'He\u2019s come to look for me. Of course he has. His hand.', ['Luca', 'Lean. I\u2019ve got what\u2019s left of you.'], 'Now up, out of his arms, and over.', 'Moonlight. A different window. This one\u2019s asleep, the lamb. Hush.', 'Over his desk. Low, low.', 'Somebody switched a light on. Two of them. Fine.', 'I can hear strings. Up, before they stop.', 'And the trees are paper again. Her hand, and the light behind her.', 'Twice round. A ghost can turn for ever. She only has to want something.', 'He\u2019s falling. Get in front of him. Up!', 'And down like snow. The moon hasn\u2019t moved. We have hours yet.'],
      close: [
        ['', 'I timed it by the music. Nine bars. In nine bars I crossed a dead man\u2019s library and put two guards on a rug.', { at: 0, her: [0, 'spent', -20], cam: [.05, 1.4, 1.6, .3, .02] }, { her: [.5, .2, .2, .4] }],
        ['', 'There was a ticking. I came back with it still in my ears.', { cam: [.02, 1.55, 1.0, .2, 0] }, { her: [.8, -.1, 0, 0] }],
        ['Luca', 'You\u2019re freezing.', { luca: [.80, 'warm', 0], her: [.14, 'give', 0], cam: [.47, 1.13, 1.0, -.16, .16, 1] }, { luca: [.8, -.2], her: [.4, .1] }],
        ['', 'He turned my hands over. There was ink on my thumb. Blue. The kind they stamp on money.', null, { her: [.9, -.2, 0, .9], luca: [.9, -.3, 0, .9] }],
        ['Luca', 'New hobby?', { cam: [.46, 1.4, 1.7, -.2, .02] }, { luca: [.7, .3, 0, 0], her: [.6, .2, 0, 0] }],
        ['', 'He made it a joke so that I could have somewhere to stand. That\u2019s what he does. That\u2019s all he has ever done.', null, { her: [.8, .3] }]] },

    { name: 'What was in the case', look: ['woods', 'house'], mood: { up: 0, soft: 12 }, sore: .4, world: 1, flip: 'none', stay: 3,
      stage: [[['who', 2.0, 'guard', { nap: 1 }]], [['who', 4.4, 'guard', { nap: 1 }]], [['desk', 6.4, 0], ['take', 6.4, 1.0, 'box']], [['who', 9.0, 'guard']], [['light', 11.0, 2.4]], [['life', 0], ['hand', 13.0, 2]], [['light', 11.4, 1.42, { hold: 1 }]], [['light', 14.0, 2.42]], [['life', 1], ['who', 16.2, 'guard'], ['who', 17.3, 'high', { tough: 1.3 }]], [['civ', 19.2, 1]], [['desk', 21.2, 1]], [['who', 24.6, 'offer', 1]], [['who', 26.4, 'lunge'], ['exit', 28.4]]],
      open: [
        ['', 'It was under glass at the end of the room, between a dead man\u2019s chess set and a dead woman\u2019s shoes.', { at: 1, her: [0, 'stand', 0], cam: [.1, 1.3, 3.0, -.3, .02] }, { her: [.4, 0] }],
        ['', 'The shoes were pink. The tips were gray and broken in. Someone had sewn the ribbons on with dental floss.', { cam: [.02, 1.55, 1.05, .2, .01] }, { her: [.7, -.1, 0, .6] }],
        ['', 'I thought: because thread is for people who sit down. And then I thought: who told me that?'],
        ['Teo', 'Leave those. They\u2019re bad luck. The box, Style. That\u2019s the one Bird\u2019s got a buyer for.', { teo: [-.85, 'pockets', 34], cam: [-.4, 1.4, 2.1, .2, .02] }, { teo: [.4, .2], her: [.6, 0, 0, 0] }],
        ['Style', 'What does it do?'],
        ['Teo', 'It\u2019s a music box. I\u2019m going to say it does music.', { cam: [-.82, 1.54, 1.1, .2, .01] }, { teo: [.1, 1] }]],
      mid: ['Two between me and it. This one snores in three-four time.', 'And this one. Goodnight, sweetheart.', ['Teo', 'Lift it from underneath. Gently. Don\u2019t open the lid.'], 'I opened the lid. It\u2019s so loud. It\u2019s so small, and it\u2019s so loud.', 'I know this. I know this. It goes up here. Up!', 'And here he is, on the beat, with his hand out. It was his cue. It was always his cue.', ['Luca', 'Hold there. You\u2019re humming. You never hum.'], 'It has an ending. In the other life I always stop before the ending. Up.', 'They\u2019ve stopped being asleep.', 'The old man himself, in his good hat. He isn\u2019t calling anyone. He\u2019s listening. Go round him softly.', 'He said, take it. He said, I never found out whose it was. Over!', 'One with a gun, and I am not throwing this.', 'Last one. Mind the box. Mind the box.'],
      close: [
        ['Bird', 'Well, open it, then. We\u2019ve all been shot at for it.', { at: 2, as: 1, snow: 0, her: [0, 'palm', -20], bird: [-1.0, 'fold', 10], teo: [.95, 'pockets', 34], cam: [-.1, 1.4, 2.9, .1, .02] }, { bird: [-.2, .4], her: [.4, .1, 0, .8], teo: [.1, .5] }],
        ['', 'A little tin dancer on a spring. One arm gone. She turned all the way round and the tune climbed up after her.', { cam: [.04, 1.35, 1.15, .2, .05] }, { her: [.8, .3, 0, 1] }],
        ['', 'I did the arms. I didn\u2019t mean to. I was in a car with an old woman and my brother, and I did the arms.', { her: [0, 'open', -10], cam: [.02, 1.45, 1.5, .2, .01] }, { her: [.9, .4, .5, 0] }],
        ['Bird', 'Where did you see that?', { bird: [-1.0, 'fold', 10], cam: [-.95, 1.52, 1.1, .2, .01] }, { bird: [.7, -.1] }],
        ['Style', 'I didn\u2019t.', { her: [0, 'stand', -20], cam: [.02, 1.55, 1.0, .2, .01] }, { her: [1, -.3, 0, 0] }],
        ['', 'Nobody said anything for a whole red light. Then Bird told the buyer it was broken, and gave it to me.', { cam: [-.1, 1.4, 2.9, .1, .02] }, { bird: [.3, .3], teo: [.6, .1], her: [.7, .3] }]] },

    { name: 'One step', look: ['studio', 'house'], mood: { up: 14, soft: 0 }, sore: .9, world: 0, flip: 'none',
      stage: [[['light', 1.7, 2.4]], [['light', 3.9, 2.45]], [['life', 1], ['who', 6.0, 'guard', { nap: 1 }]], [['civ', 7.9, 0]], [['light', 9.7, 2.4]], [['life', 0], ['light', 9.0, 1.1, { hold: 1 }]], [['soft', 11.2]], [['light', 13.0, 2.5]], [['life', 1], ['desk', 15.0, 1]], [['who', 17.2, 'guard']], [['light', 19.0, 2.4]], [['life', 0], ['turn', 19.8, 3]], [['light', 21.6, 2.5]]],
      open: [
        ['', 'Eleven at night. I told them I was rehearsing.', { at: 0, her: [0, 'tie', -20], cam: [.1, .95, 2.5, .3, .04] }, { her: [.3, 0, .3, 1] }],
        ['', 'New shoes. Bend the shank until it gives. Shut the box in a door. Glue the tip. Sew it with dental floss.', { cam: [.22, .32, 1.1, .25, .10] }],
        ['', 'Forty dollars of satin and burlap. That\u2019s nine pairs this week.'],
        ['Wren', 'Is it all right if I leave the piano light on?', { her: [0, 'stand', -30], wren: [-1.25, 'stand', 20], cam: [-.55, 1.3, 2.6, .25, .02] }, { wren: [.6, .3], her: [.3, .1, 0, 0] }],
        ['', 'The girl from the third row. She watches my feet. She\u2019s nineteen. She\u2019s going to be wonderful and nobody has told her to eat.', { cam: [-1.2, 1.5, 1.1, .2, .01] }, { wren: [.5, .4] }],
        ['Wren', 'You\u2019re only doing the one step.', null, { wren: [.8, 0] }],
        ['Style', 'Go home, Wren.', { cam: [.02, 1.55, 1.05, .2, .01] }, { her: [.2, -.2] }]],
      mid: ['It has to be a leap. Turns don\u2019t do it. I\u2019ve checked.', 'Higher. Four fifths of a second isn\u2019t enough to say hello.', ['Teo', 'There you are. Shh. Big fella\u2019s napping.'], 'A cleaner, scared to death. Turn round her. Tell her it\u2019s fine. It\u2019s fine.', ['Teo', 'What was the name of the dog? The one that ate your shoes?'], 'Biscuit. It was Biscuit. I didn\u2019t get to say it. Hold. Hold. There\u2019s the foot.', 'He asked me something only he would ask. Quietly, now. Think.', 'Go back and tell him.', 'Biscuit! The dog was Biscuit! Over!', ['Teo', 'What dog? Style, behind you!'], 'He\u2019d already forgotten asking. For him it was an hour ago. Stay. Stay. Up.', 'Three. So the time doesn\u2019t match. So what. Three.', 'Again.'],
      close: [
        ['', 'I took the shoe off and the toe came up the color of a plum.', { at: 0, her: [0, 'tie', -20], cam: [.2, .34, 1.1, .3, .08] }, { her: [.9, -.4, .3, 1] }],
        ['', 'We had a dog called Biscuit. I had forgotten him completely. You can\u2019t dream a thing you\u2019ve forgotten.', { cam: [.1, 1.0, 1.9, .3, .03] }, { her: [.8, .5, 0, .5] }],
        ['', 'He\u2019s real. He\u2019s real, he\u2019s real, he\u2019s real.', { her: [0, 'spent', -20], cam: [.03, 1.45, 1.1, .2, .01] }, { her: [1, .9, .3, 0] }],
        ['Wren', 'Who were you talking to?', { wren: [-1.3, 'stand', 20], cam: [-.55, 1.35, 2.7, .2, .02] }, { wren: [1, -.3], her: [.7, 0, 0, 0] }]] },

    { name: 'Dov counts', look: ['studio', 'house'], world: 1, flip: 'none', stay: 2,
      stage: [[['who', 2.0, 'guard', { nap: 1 }]], [['who', 4.6, 'guard', { nap: 1 }]], [['who', 6.6, 'guard', { tough: 1.3 }]], [['desk', 8.6, 1], ['take', 8.6, 1.0, 'bag']], [['who', 12.0, 'offer', 1]], [['civ', 14.0, 0]], [['who', 15.8, 'guard'], ['who', 16.9, 'high']], [['gate', 19.0]], [['who', 20.9, 'lunge'], ['who', 22.0, 'guard', { tough: 1.4 }]], [['desk', 24.0, 0]], [['who', 26.2, 'guard'], ['who', 27.2, 'high', { tough: 1.6 }], ['exit', 29.2]]],
      open: [
        ['Dov', 'Tell me the count again.', { at: 1, her: [0, 'stand', 0], dov: [-1.0, 'fold', 34], cam: [-.45, 1.35, 2.3, .15, .02] }, { dov: [1, -.4], her: [.2, .4] }],
        ['Style', 'Five, six, seven, eight.'],
        ['Dov', 'Why do you never do one to four?', { cam: [-.95, 1.54, 1.1, .2, .01] }, { dov: [.8, 0] }],
        ['', 'I opened my mouth, and I didn\u2019t know. One to four is for the orchestra. Whose orchestra?', { cam: [.02, 1.55, 1.05, .2, .01] }, { her: [.9, -.1] }],
        ['Teo', 'Kids. Philosophy later. There are nine people in this house and two of them just sat up.', { teo: [.95, 'pockets', 34], cam: [-.05, 1.35, 2.9, .1, .02] }, { teo: [.2, .6], her: [.1, .2], dov: [1, -.5] }],
        ['', 'He had a hand flat on the wall when he said it. Like a man leaning. Teo doesn\u2019t lean.', { cam: [.92, 1.5, 1.15, -.2, .01] }, { teo: [.6, .2, .1, 0] }]],
      mid: ['First one\u2019s still dreaming. Shoulder. Hush.', 'And this one. If I drop anything now, everybody\u2019s up.', 'Awake, and built like a door. Mix it up, he learns. Hand, foot, turn.', ['Teo', 'Bag\u2019s on the desk! Grab it on your way over!'], 'He aims first. Give him something to hold.', 'Sorry. Sorry. Coming round you. You were never here.', 'Two. They\u2019re both on the downbeat. I\u2019ll take the and.', ['Dov', 'Style! It\u2019s coming down! Five, six, seven!'], 'He\u2019s counting. Listen to him. He\u2019s standing in all this noise and he\u2019s counting. Eight.', ['Teo', 'Last desk. After this I\u2019m buying Bird a boat.'], 'The door\u2019s behind those two. Finish the phrase.'],
      close: [
        ['Dov', 'I didn\u2019t freeze.', { at: 1, her: [0, 'spent', -10], dov: [-1.0, 'stand', 34], cam: [-.45, 1.4, 2.3, .15, .02] }, { dov: [.4, .8], her: [.3, .5] }],
        ['Style', 'You didn\u2019t freeze.', null, { her: [.3, .9] }],
        ['Teo', 'Pancakes. Everyone. I\u2019m paying with this gentleman\u2019s money.', { teo: [.95, 'laugh', 34], cam: [-.05, 1.4, 2.8, .1, .02] }, { teo: [.1, 1, .3], dov: [.2, .8], her: [.2, .8] }],
        ['', 'He took the stairs one at a time. He stopped halfway and pretended to look at a painting.', { dov: null, teo: [.95, 'chest', 34], cam: [.92, 1.46, 1.2, -.2, .01] }, { teo: [.8, -.3, .3, .8] }],
        ['', 'It was a painting of a wall.', { sound: 'heart', her: [0, 'stand', 0], cam: [.02, 1.56, 1.0, .2, 0] }, { her: [1, -.5, 0, 0] }]] },

    { name: 'Until the bell', look: ['woods', 'house'], mood: { up: 20, soft: 2, back: .10 }, sore: 1, world: 0, flip: 'none', stay: 4,
      stage: [[['light', .5, 1.9]], [['hand', 1.8, 2]], [['light', .3, 1.42]], [['light', 3.0, 2.45]], [['life', 1], ['who', 5.2, 'guard']], [['desk', 7.2, 0]], [['who', 9.4, 'guard', { nap: 1 }]], [['who', 11.4, 'lunge']], [['light', 13.3, 2.4]], [['life', 0], ['hand', 15.6, 1]], [['turn', 16.4, 3]], [['light', 18.2, 2.5]], [['life', 1], ['who', 20.4, 'guard'], ['who', 21.5, 'lunge']], [['light', 23.4, 2.4]], [['life', 0], ['who', 25.3, 'high'], ['who', 26.5, 'passe']], [['light', 28.2, 2.5]], [['soft', 29.8]]],
      open: [
        ['', 'Last performance of the run. They\u2019ve put chairs in the aisles.', { at: 0, her: [0, 'ready', 0], cam: [.1, 1.3, 3.5, -.5, .02] }, { her: [.2, .3, 0, 0] }],
        ['Ilse', 'I am supposed to give you notes. I have none. I have never had none. It frightened me.', { ilse: [-1.25, 'fold', 10], cam: [-.6, 1.3, 2.5, .25, .02] }, { ilse: [.7, -.2], her: [.4, .1] }],
        ['Ilse', 'When I was dancing I had a year like this. I thought I was being brave. I was being a coward, very high up.', { cam: [-1.2, 1.52, 1.05, .2, .01] }, { ilse: [.6, -.3] }],
        ['Style', 'What were you scared of?', { cam: [.02, 1.55, 1.05, .2, .01] }, { her: [.6, 0] }],
        ['Ilse', 'Tuesday. An ordinary one, with nothing in it I could be perfect at.', { cam: [-1.2, 1.52, 1.05, .2, .01] }, { ilse: [.8, .1] }],
        ['', 'There\u2019s a bell at the end of the act. When it rings the sun is up, and he lives, and she goes back in the ground.', { ilse: null, her: [0, 'ready', 0], cam: [.02, 1.56, 1.0, .15, 0] }, { her: [.6, .1, 0, 0] }]],
      mid: ['Up out of the ground.', 'His hand. He\u2019s tired already. They\u2019ve been at him for hours.', ['Luca', 'I\u2019m supposed to be the one who\u2019s dying. Why are you shaking?'], 'Because I\u2019m going. Up!', 'Lamplight. Teo\u2019s on the stairs. Nobody touches him. Nobody.', 'Over. Get between.', 'Let that one sleep. God, let somebody sleep.', 'Down. Stay down.', 'It isn\u2019t dawn yet. Keep him on his feet. Up!', 'His hand again. I don\u2019t know any more whose. It\u2019s warm.', 'Three. Look at me, not at him. I\u2019m the one who\u2019s dead. Look at me.', 'Higher. If I stay up he can sit down.', 'Two of them, and he\u2019s sitting on the bottom step with his hand on his heart. Move.', 'Teo. Get up. The count\u2019s not finished. Up!', 'Girls. Sisters. Stand aside.', 'All of it. One more. Until the bell.', 'There. That\u2019s the bell. Now put me down. So softly. He\u2019s asleep.'],
      close: [
        ['', 'They stood up. All of them. I had my eyes on the third balcony and I was listening for breathing.', { sound: 'house', at: 0, her: [0, 'bow', -10], cam: [.1, 1.15, 3.0, .35, .03] }, { her: [.5, .3, .3, .6] }],
        ['Luca', 'Who is he, Style? And don\u2019t say dry ice.', { her: [0, 'spent', -20], luca: [.95, 'stand', 34], cam: [.5, 1.4, 2.2, -.2, .02] }, { luca: [.8, -.1], her: [.8, 0, 0, 0] }],
        ['Style', 'Walk me to the phone.', null, { her: [1, .2] }],
        ['', 'There\u2019s one left in the whole street. It\u2019s by the stage door. I don\u2019t think anyone has used it since me.', { at: 2, as: 0, snow: 0, luca: null, her: [4.55, 'cold', -20], cam: [4.5, 1.3, 3.3, .25, .02] }, { her: [.6, -.1, 0, 0] }],
        ['', 'The night I got in, I ran out here in my shoes to tell him. I let it ring and ring. I was so angry with him for not being home yet.', { cam: [4.55, 1.55, 1.1, .2, .01] }, { her: [1, -.3, 0, .5] }],
        ['', 'I still know the number. My hand still knows it.', { her: [4.55, 'phone', -20], cam: [4.65, 1.4, 1.5, .25, .02] }, { her: [.8, -.1, 0, .3] }],
        ['', 'It rang.', { sound: 'ring', cam: [4.6, 1.56, 1.05, .2, .01] }, { her: [.9, 0, .8, 0] }],
        ['', 'Same street. No snow. My boots, my jacket, my brother, and pancakes going cold in a paper bag.', { at: 2, as: 1, snow: 0, her: [4.0, 'stand', 0], teo: [3.1, 'pockets', 34], cam: [3.8, 1.35, 3.0, .15, .02] }, { her: [.2, .5, 0, 0], teo: [.1, .8] }],
        ['Teo', 'Nobody\u2019s rung that thing in ten years. Leave it.', { sound: 'ring', cam: [3.15, 1.54, 1.2, .2, .01] }, { teo: [.6, .2] }],
        ['', 'I don\u2019t know why I did it.', { teo: [3.1, 'pockets', 34], her: [4.55, 'phone', -20], cam: [4.5, 1.4, 1.7, .2, .02] }, { her: [.7, .1] }],
        ['Style', 'Hello?', { cam: [4.6, 1.56, 1.05, .2, .01] }, { her: [.8, 0] }],
        ['', 'There was somebody there. She was out of breath, like someone who has been dancing.', { sound: 'heart', cam: [4.6, 1.56, .95, .15, 0] }, { her: [1, -.2, 0, 0] }],
        ['', 'She said, \u201cTeo?\u201d', null, { her: [1, -.6, .2, 0] }],
        ['', 'She had my voice.', { sound: 'heart', her: [4.55, 'phone', -20], teo: null, cam: [4.6, 1.9, 5.2, .1, .04] }, { her: [1, -.7, 0, 0] }]] }
  ]
};
if (typeof module !== 'undefined') module.exports = CHAPTER2;
