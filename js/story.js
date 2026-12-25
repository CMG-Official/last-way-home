// The words: radio from home, people you meet, and how it ends.
export const RADIO = [
  { s: 480, who: 'Ma', t: 'If anyone gets this: we are at Hearthstead, both of us. The line is still standing. Please, somebody tell our driver to come home.' },
  { s: 2600, who: 'Tam', t: 'Is it you? Ma says don\'t waste the battery. I made you a flag out of the kitchen curtain.' },
  { s: 7300, who: 'Ma', t: 'Millrace still trades. Don\'t stop anywhere after dark if you can help it. They hear engines.' },
  { s: 11600, who: 'Tam', t: 'There\'s nine of us in the school now. A man here says you can roll a train with the engine off and they won\'t hear it. Is that true?' },
  { s: 15400, who: 'Ma', t: 'The valley was pretty once. Your father proposed at Two Rivers. He was sick the whole way there.' },
  { s: 21000, who: 'Tam', t: 'We ate the last of the good peaches. I hid one for you. Don\'t tell Ma.' },
  { s: 24300, who: 'Ma', t: 'The wires are down across the Red Waste. If you\'re on electric, get up speed and coast. Your grandfather did it for a bet.' },
  { s: 29200, who: 'Tam', t: 'Seven of us now. Ma says I shouldn\'t have told you that.' },
  { s: 33600, who: 'Ma', t: 'It snowed. The dead slow down in it, but there are so many. We bring the lamp up every night at six. Look for it.' },
  { s: 38000, who: 'Tam', t: 'Can you hear the horn from here? I keep thinking I can hear it.' },
  { s: 41000, who: 'Ma', t: 'The pantograph ices over up there. Lower it and knock it clean. And eat something.' },
  { s: 44200, who: 'Tam', t: 'I can see your light. I can SEE it. Ma, come here.' }];
export const CREW = [{ name: 'Oren', role: 'cook', line: 'I can cook. Mostly beans, but I can cook.' }, { name: 'Sefa', role: 'mechanic', line: 'I kept buses running for twenty years. A train\'s just a long bus.' }, { name: 'Brisk', role: 'gunner', line: 'Give me the big gun and don\'t talk to me before noon.' }, { name: 'Noor', role: 'cook', line: 'I haven\'t spoken to anyone in a month. Is this too loud?' }, { name: 'Halden', role: 'mechanic', line: 'Your bearing\'s singing. I heard you a mile out.' }, { name: 'Pim', role: 'gunner', line: 'I counted my bullets twice. There\'s one. Please.' }];
export const ROLE = { cook: 'Cook. You get hungry more slowly', mechanic: 'Mechanic. Repairs the train as you go', gunner: 'Gunner. Runs the roof gun for you' };
export const DEATH = { zed: ['They got you', 'The train rolled on a little way without its driver.'], train: ['Wrecked', 'The engine will not move again.'], hunger: ['Starved', 'There was a whole kitchen in the next cart.'], cold: ['Frozen', 'You sat down for a minute, just to rest.'], heat: ['Heatstroke', 'The Red Waste keeps what it catches.'], left: ['Left behind', 'You watched the tail lamp until it was gone.'], fall: ['Bad landing', 'The platform was further down than it looked.'] };
export const ending = day => day <= 11 ? ['Home', 'Tam runs the length of the platform before you have stopped. The flag really is a curtain. The peach is a bit soft. It is the best thing you have ever eaten.'] : day <= 17 ? ['Home, late', 'Four people are waiting where there were nine. Your mother does not ask what took so long. Tam gives you half a peach and says he was sure, he was always sure.'] : ['A lamp in the window', 'The platform is empty, but the lamp is lit and the stove is warm. The note says: gone to meet you, took the handcar, look for the flag. You turn the train around.'];
