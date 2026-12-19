// Shared by the launcher and the controller. Only the current public cue goes to devices.
(function(root){
'use strict';
const themes=['general','christmas','newyear'];
const split=s=>s.split('|');
const edition=(t,values)=>values[Math.max(0,themes.indexOf(t))];
const titles={
 wrap:'Paper Instructions|Gift-wrapping Instructions|Party Paper Crafts',
 crisis:'Festival Crisis Control|Christmas Crisis Control|Countdown Crisis Control',
 market:'Market Day|Christmas Market|Midnight Market',code:'Control Room|Christmas Lights Control|Midnight Code Control',
 missions:'Secret Missions|Christmas Missions|New Year Missions',wave:'Wavelength|Christmas Wavelength|New Year Wavelength',
 auction:'The Kit Auction|The Gift Auction|Party Auction',mystery:'The Missing Trophy|The Missing Star|The Missing Clock',
 factory:'Design Studio|The Gift Factory|Party Design Studio',alibi:'The Alibi|Christmas Alibi|Midnight Alibi',
 fish:'Fishbowl|Christmas Fishbowl|New Year Fishbowl',chameleon:'The Chameleon|The Christmas Chameleon|The New Year Chameleon',
 task:'Taskmaster|Christmas Taskmaster|New Year Taskmaster',back:'Back-to-back Drawing|Back-to-back Christmas Cards|Back-to-back Party Posters',
 taboo:'Taboo|Christmas Taboo|New Year Taboo',dilemmas:'Dilemmas|Christmas Dilemmas|New Year Dilemmas',
 predictions:'What Happens Next?|Christmas Predictions|New Year Predictions',
 artist:'The Fake Artist|The Fake Christmas Artist|The Fake Party Artist',route:'Delivery Route|Christmas Delivery Route|Midnight Delivery Route',
 commercial:'The 30-second Advert|Christmas Commercial|New Year Commercial',feud:'Guess the Top Six|Christmas Top Six|New Year Top Six',
 loop:'Time Loop|Christmas Time Loop|Midnight Time Loop',codenames:'Codenames|Christmas Codenames|New Year Codenames',
 hot:'Hot Seat|Christmas Hot Seat|New Year Hot Seat',password:'Password|Christmas Password|New Year Password',
 pictionary:'Pictionary|Christmas Pictionary|New Year Pictionary',countdown:'One-minute Challenges|Christmas Challenges|Countdown Challenges',
 herd:'Herd Mentality|Christmas Herd Mentality|New Year Herd Mentality',dice:'Dice Race|Christmas Dice Race|New Year Dice Race',
 photo:'Object Hunt|Christmas Object Hunt|New Year Object Hunt',snowball:'Paper Ball Questions|Christmas Snowball Questions|New Year Questions',
 connections:'Connections|Christmas Connections|New Year Connections',scatter:'Scattergories|Christmas Scattergories|New Year Scattergories',
 conveyor:'Conveyor Belt|Christmas Conveyor Belt|New Year Conveyor Belt',never:'The Never-Finished Structure|The Never-Finished Tree|The Never-Finished Decoration',
 domino:'Domino Effect|Christmas Domino Effect|Midnight Domino Effect',news:'Breaking News|Christmas Newsroom|New Year’s Newsroom',
 committee:'The Planning Committee|Christmas Committee|New Year Committee',court:'The Hearing|Christmas Courtroom|New Year Courtroom',
 reverse:'Find the Link|Christmas Links|New Year Links'
};
function title(a,t){return titles[a.id]?edition(t,split(titles[a.id])):a.name;}
const packs={
 expert:[
 'Why left socks disappear|How to train a bus to wait for you|Why cats sit on your homework|How to open a hotel for ghosts|How to teach a robot to whisper|How to grow square tomatoes|How to sell water to a fish|Why every queue moves faster than yours',
 'How to teach a snowman to dance|How to deliver a present without a door|Why reindeer refuse to fly on Tuesdays|How to wrap a bicycle in a minute|How to stop a cat climbing a Christmas tree|Why elves never lose their keys',
 'How to make a one-second firework last an hour|Why clocks stop at midnight|How to plan a silent countdown|How to keep a resolution for one day|How to celebrate twice in one night|How to teach a dog the date'],
 commercial:[null,
 'A self-wrapping box for busy families|A silent bell for a sleeping baby|A tree that feeds the cat for people on holiday|A pocket chimney for flats|An unbreakable bauble for pet owners|A scarf for three friends',
 'A clock that adds one more minute for late guests|A party horn that whispers for tired neighbours|A reusable firework for a town council|A hat that remembers names for shy guests|An alarm for forgotten resolutions|A camera that waits for everyone to smile'],
 photo:[null,
 'Make a tree from three objects.|Find a tiny sleigh for a pencil.|Make a snowman without snow.|Find a surprising stocking filler. Explain who needs it.|Make a star from stationery.|Show a present that will not fit in a box.',
 'Make a clock with no numbers.|Show midnight using two objects.|Find something that could replace fireworks.|Make a party hat for a pen.|Show a new start without using words.|Arrange a countdown using three objects.'],
 future:[null,
 'You delivered all the presents by bike.|You made a tree from old books.|Your Christmas dinner won a prize.|You opened a hotel for reindeer.|You invented wrapping paper people can eat.|You organised a concert without instruments.',
 'You kept a resolution for a whole year.|You ran the first silent New Year party.|Your town celebrated midnight twice.|You made January a day longer.|You taught the whole town a new skill.|You spent a year without buying anything new.'],
 wrap:[null,
 'Make a paper stocking that holds a pencil.|Wrap a gift with a window for the label.|Fold a gift card with a hidden message.|Make a paper tree that opens into a card.|Make a sleeve for two pretend candy canes.|Wrap a pencil as a cracker with two loose ends.',
 'Make a party hat for a pencil.|Fold a ticket with a hidden number.|Make a pocket for a secret resolution.|Make a wristband with a removable label.|Fold a place card that stands up.|Make a paper envelope for a future message.'],
 bluff:[
 'On this island every visitor gets an empty envelope.|Bus drivers clap at the last stop.|Every café has one blue spoon.|The museum gives you a stone on the way out.|New students must name a chair.|The library closes for one minute at noon.',
 'The youngest guest wraps an empty box.|Everyone puts a spoon on the tree.|Children leave a map for the reindeer.|The first present must be opened outside.|One sock hangs on every door.|People sing to the potatoes before dinner.',
 'At midnight everyone wears one glove.|The oldest clock is hidden for a day.|People start January by drawing a door.|Guests count down in whispers.|Each family saves one grape until February.|People greet the first bus of the year.'],
 countdown:[null,
 'Name five gifts that cost nothing. Give a reason for each.|Draw a tree in six lines. A partner must recognise it.|Make a paper star. It must balance on a book for five seconds.|Name four things a reindeer might pack. Explain why.|Invent a toy. Two people must explain how it works.|Link snow to dinner in four words. Explain each link.',
 'Name five ways to celebrate quietly. No repeats.|Build a paper 12 that stands for five seconds.|Give four promises a robot could keep. Explain how.|Invent a three-step countdown. A partner must repeat it.|Name five things to take to a party. Each must have a different use.|Link clock to breakfast in four words. Explain each link.'],
 loop:[
 'A café brings the wrong lunch.~The other customer wants yours.|A passenger misses the bus.~The driver is waiting for that passenger.|A shop has one umbrella left.~It has a hole in it.|You find a phone on a bench.~It starts ringing in your bag.|Two visitors have the same seat.~One ticket is for tomorrow.|A guest cannot open a hotel room.~The key opens a cupboard.',
 'Two gifts have the same label.~One box starts to move.|You buy the last tree.~It is taller than the room.|The cooks lose the recipe.~A guest knows it by heart.|Someone hears bells on the roof.~The sound comes from a phone.|The shop has run out of wrapping paper.~The customer bought a bicycle.|A guest brings a cake.~Everyone else has brought one too.',
 'The clock stops at 11.59.~Every phone shows a different time.|Friends choose a party song.~The speakers only play it backwards.|Two people make the same resolution.~Only one can keep it.|A guest arrives a day early.~The host is a day late.|The lights go out during the countdown.~The neighbours start counting up.|You open a letter from last January.~It describes today exactly.'],
 news:[
 'A bus has no driver.~It is a film set.|The school has banned chairs.~The chairs are being repaired.|A dog has won a race.~It crossed the line before the start.|An island has disappeared.~The map was upside down.',
 'The town tree has vanished.~It is on wheels.|Reindeer have stopped work.~Their food arrived at the wrong address.|Every present has the same name.~The printer is stuck.|It is snowing inside the station.~A theatre company is rehearsing.',
 'The countdown has stopped at three.~A child has the microphone.|The town clock is an hour fast.~It is on loan from another city.|A party has no guests.~The invitation says next year.|A silent firework wins a prize.~The judges watched a video on mute.'],
 court:[
 'A café charged a customer for sitting down.~The menu says seats cost extra, in tiny letters.|A robot threw away a painting.~It was inside a recycling box.|A player took a second turn.~The first turn was interrupted by a fire alarm.|A hotel woke every guest at six.~One group had booked an early start.',
 'An elf opened a gift.~Something inside was crying.|A neighbour moved the town tree.~It was blocking a ramp.|The chef ate the last biscuit.~A note said “For the cook”.|A shop reused last year’s cards.~Every card carried the wrong date.',
 'A DJ stopped the music before midnight.~The neighbours had asked for quiet.|A guest started the countdown early.~The town clock was slow.|The host cancelled the fireworks.~Birds were nesting nearby.|A runner broke a promise to train daily.~The doctor advised a rest.'],
 committee:[
 'Plan a park day. Picnic 3, games 2, music 2, tent 4, guide 1.~Rain is coming. Include the tent or move indoors for 2.|Open a café. Cake 3, fruit 2, drinks 2, seats 4, signs 1.~A group needs seats or a takeaway service for 2.|Run a trip. Bus 4, walk 1, lunch 3, museum 3, games 2.~The museum closes. Include food and transport.',
 'Run a Christmas fair. Tree 3, choir 2, lights 2, snacks 3, stall 1.~Power fails. Replace lights with paper stars for 1 or drop them.|Plan a gift swap. Cards 1, toys 4, books 3, snacks 2, music 2.~Every guest wants something to read. Include books or cards.|Plan a winter show. Choir 3, costumes 4, lights 2, seats 2, posters 1.~The hall gets smaller. Seats now cost 4.',
 'Plan a party. DJ 4, games 2, drinks 2, photos 3, hats 1.~The neighbours need quiet. Drop the DJ or rent headphones for 2 extra.|Plan a countdown. Clock 2, lights 3, band 4, snacks 2, signs 1.~The band cancels. Include a clock and signs.|Plan a January club. Art 3, sport 4, books 2, games 2, tea 1.~Only indoor activities are possible. Drop sport or pay 2 extra.'],
 reverse:[
 'key · phone · ticket~a bicycle|book · door · bottle~a window|bus · lift · train~a chair|spoon · fork · knife~a straw|watch · ring · scarf~a belt|pillow · towel · blanket~a sheet',
 'star · bell · light~a sock|box · paper · ribbon~a bag|tree · wreath · leaf~a paper star|cake · orange · biscuit~a candle|hat · boots · gloves~a scarf|card · letter · parcel~a text message',
 'clock · watch · phone~a calendar|drum · bell · whistle~a balloon|January · Monday · morning~a birthday|glass · plate · bowl~a paper cup|hat · mask · badge~a ticket|song · dance · game~a speech']
};
const formats={
 news:['Report the story, then correct it on air.','Reporter and witness. In larger groups add a presenter and a fact-checker.',['Report what happened. Ask the witness two questions.','Reveal the update. Which part of the report needs changing?','Give a corrected headline and explain the mistake. Swap roles.'],'“An empty bus drove away.” “Did you see it move?”',['What happens after the update?','Repeat the same report.','Correct the report.',1],['At first we thought …','According to …','We can now confirm …'],60,45,'Reveal update','Give a new headline. Correct one claim and say why.'],
 court:['Decide whether a surprising decision was fair.','In pairs take opposite sides. With three or more, add a chair and witnesses.',['Give one reason for and one against.','Reveal the evidence and swap sides. Answer the strongest argument.','Agree on a fair solution. If you disagree, say what would change your mind.'],'“The driver was late, but stopping to help was fair.”',['After the evidence, whose side do you argue?','The other side.','My original side.',0],['It was fair because …','Even so …','A fair solution would be …'],60,75,'Reveal evidence','Swap sides. Answer the other argument, then agree on a fair solution.'],
 committee:['Choose a plan that costs eight points or less.','Pairs or groups of four. One person adds the costs. Another checks the plan.',['Choose at least three different items. Spend up to eight points.','Give a reason for each choice. Reveal the change.','Revise the plan. Say what you kept, what you cut and the new total.'],'“Bus four, lunch three and a walk one. That makes eight.”',['Can you spend nine points?','Yes.','No.',1],['That costs …','We could drop …','If we keep …'],90,60,'Change the plan','Choose at least three items again. Explain one change. Check the total is eight or less.'],
 reverse:['Find a link between three things. Test it on a surprise fourth.','Work in pairs. Take turns proposing and testing links.',['Name something all three have in common. Give one example for each.','Reveal a fourth item. Does it fit your link? Explain.','Change one part of your link to include or exclude it. Swap speakers.'],'“A coat, a shirt and jeans can have pockets. Socks usually don’t.”',['Must you guess a secret answer?','No. Explain a link that works.','Yes.',0],['They all …','It fits if …','Unlike the others …'],35,35,'Test the link','Does it fit? Explain, then change the link to get the opposite answer.'],
 loop:['Play the same short scene twice. Change one fact.','Pairs act at their desks. A third student can watch for changes.',['Agree who you are. Play the scene for 30 seconds.','Reveal the twist. Start again with the same first line.','Compare the endings. Swap roles for a new scene.'],'“Can I have my ticket?” This time the ticket is a day old.',['What stays the same?','The ending.','The first line.',1],['Excuse me …','In that case …','This time …'],30,30,'Reveal the twist','Repeat the first line. Play again, then compare the endings.']
};
const first={news:'Give a headline. Interview a witness with two questions.',court:'Give one reason on each side before you see the evidence.',committee:'Pick at least three items. You have eight points. Explain your choices.',reverse:'Find a link. Explain how each item fits.',loop:'Choose your roles. Play the scene for 30 seconds. Remember the first line.'};
const themesFor={
 general:['a local festival','the school fair','a trophy','a café','a museum','a park','a theatre','a station'],
 christmas:['a Christmas show','the Christmas market','a star','a toy shop','a workshop','a bakery','a theatre','a market'],
 newyear:['a countdown party','the New Year concert','a clock','a concert hall','a dance studio','a hotel','a café','a station']
};
const topics={
 general:'Plan a trip for six people.|Invent a café with one unusual rule.|Choose a new sport for your town.|Design a room where nobody gets bored.|Plan a picnic with one bag.|Choose three things for a long journey.',
 christmas:'Plan a Christmas meal without an oven.|Choose a gift everyone can share.|Find a new job for a reindeer.|Organise a show with no money.|Design a tree for a tiny room.|Plan a market stall for a rainy day.',
 newyear:'Plan a quiet countdown.|Choose a promise the class can keep.|Create a new January tradition.|Plan a party with no electricity.|Design a time capsule.|Choose a place to watch the first sunrise.'
};
const stories={
 general:['a lost cyclist|a tired chef|a young inventor|a talking suitcase','a spare key|a bus ticket|a paper boat|a broken umbrella','the last train leaves|all the doors open|a phone rings underground|the map changes'],
 christmas:['an elf on holiday|a lost reindeer|a singing baker|a nervous snowman','a parcel with no name|a golden bell|a melting star|an enormous stocking','the tree starts talking|the sleigh disappears|all the gifts swap places|the lights spell a name'],
 newyear:['a time traveller|a sleepy DJ|a clock maker|the last guest','a missing calendar page|a silent party horn|a letter from next year|a broken clock','the countdown goes backwards|January never arrives|everyone makes the same promise|midnight happens twice']
};
const polls={
 general:['Something you might lose on a bus|Phone|Keys|Wallet|Umbrella|Bag|Ticket','Something you do before a trip|Pack|Book tickets|Check the weather|Buy food|Charge your phone|Plan a route','A reason to leave a café|Price|Noise|Bad service|No seats|Cold food|Closing time','Something you borrow|Pen|Money|Book|Charger|Jacket|Bicycle'],
 christmas:['Something on a Christmas tree|Star|Lights|Baubles|Ribbon|Angel|Tinsel','A difficult gift to wrap|Bike|Ball|Plant|Umbrella|Guitar|Teddy bear','Something in a Christmas market|Food|Lights|Gifts|Music|Tree|Crowds','Something you might put in a stocking|Chocolate|Socks|Toy|Orange|Sweets|Money'],
 newyear:['What people do at midnight|Cheer|Count down|Watch fireworks|Hug|Call someone|Sleep','A common January plan|Exercise|Read|Travel|Save money|Learn a language|Cook','What might spoil a countdown|Broken clock|No power|Rain|Noise|Being late|No music','Something you take to a party|Food|Drinks|Phone|Gift|Music|Friends']
};
const incidents={
 general:['The festival map is wrong.|Print new maps|Send guides|Close one path','The band misses the bus.|Hire a local group|Sing together|Use a playlist','The park is wet.|Hire a tent|Move the stalls|Cancel the picnic','Visitors cannot find the exit.|Buy signs|Guide them out|Close a stall'],
 christmas:['The tree will not stand.|Buy a base|Build a stand|Use paper stars','The choir has lost its music.|Print copies|Teach a song|Play a recording','The gift labels are wet.|Buy new labels|Rewrite them|Let guests choose','A market stall has no roof.|Hire a tent|Share a stall|Close it early'],
 newyear:['The countdown clock stops.|Hire a screen|Count aloud|Use a phone','The DJ is late.|Book a band|Lead a dance|Play old songs','The last bus leaves early.|Hire a bus|Organise lifts|End early','The fireworks are cancelled.|Hire a light show|Make lanterns|Watch a video']
};
const bids={general:'First aid kit|Art kit|Team tickets|Water bottle|Notebook|Picnic rug|Torch|Camera|Ball',christmas:'Warm gloves|Card kit|Carol tickets|Thermal mug|Paint set|Table game|Blanket|Ribbon box|Choir passes',newyear:'Travel pass|Photo kit|Dance tickets|Alarm clock|Diary|Party game|Phone charger|Costume kit|Music pass'};
const extraDice={general:'Give two uses for a ticket.|Ask for directions in two ways.|Explain how to miss a bus.|Name three things in a café.',christmas:'Suggest two gifts for a cook.|Describe a tree without saying green.|Name three things on a Christmas table.|Give two uses for wrapping paper.',newyear:'Give two reasons to stay up late.|Name three things at a party.|Promise to change two habits.|Invite a friend to a quiet countdown.'};
const scenes={
 factory:'Copy the design for the entrance to',back:'Draw the poster for',six:'Send six-word instructions to the builders at',seating:'Seat the guests at',route:'Deliver the supplies for',conveyor:'Remember what was left behind at',shop:'Identify the missing display item at',parallel:'Guide every visitor to the right exit at',domino:'Set up the lights for',code:'Repair the controls at',evidence:'Reconstruct what happened at',given:'Exchange tokens at',deadline:'Organise four challenges for',task:'Run the challenge tent at',rule:'Decide what can come into',auction:'Buy the best kit for',market:'Trade what you need for'
};
function brief(id,t){
 const setting=themesFor[t]||themesFor.general;
 const purpose=edition(t,['visitors','gift buyers','party guests']);

 const cue={code:'Explain how to restart the welcome sign for '+purpose+'.',factory:'Tell your partner how to copy the entrance sign for '+purpose+'.',back:'Describe the poster. Your partner must draw it for '+purpose+'.',six:'Give a designer six words to recreate the sign for '+purpose+'.',route:'Route the delivery van to the '+purpose+'. Give directions before each move.',parallel:'Guide '+purpose+' to the exits. Predict which map will block the next move.',domino:'Set up the lights for '+purpose+'. Explain one side effect before pressing a switch.',given:'Exchange tokens with other '+purpose+'. Ask what they need first.',evidence:'Reconstruct the room at '+setting[1]+'. Explain what must have happened first.',shop:'Help the '+purpose+' identify a shape. Ask about a feature before guessing.',seating:'Seat the '+purpose+'. Justify each swap with a clue.',conveyor:'Remember the lost property at '+setting[1]+'. Describe one object before naming it.'};
 if(cue[id])return cue[id];
 return scenes[id]?scenes[id]+' '+setting[1]+'.':'';
}
function install({byId,gameSpec,prompts,advanced,tasks}){
 advanced.telephone=advanced.telephone.map(v=>v.replace('suspicious-looking snowman','suspicious-looking magician'));
 for(const theme of themes){
   const event=themesFor[theme][1];
   for(const [cat,sec,task,test,materials] of [
    ['Communication',90,'Invite a partner to '+event+'. Agree on a time, a place and one thing to bring.','Both partners repeat the same three details independently.',[]],
    ['Memory',90,'One player names five things to take to '+event+'. Wait ten seconds. A partner repeats the list in order.','One point per item in the right place. Change reader.',[]],
    ['Construction',150,'Make a sign for '+event+' with one sheet. Use pictures only.','It must stand for five seconds. Another player explains what the pictures mean.',['paper']],
    ['Logic',90,'At '+event+', Jo arrives before Sam. Kim comes after Sam. Leo is between Jo and Sam. Say the order.','Jo, Leo, Sam, Kim. Ask another player to explain why.',[]]
   ])tasks.push({id:theme+'-'+cat,cat,sec,task,test,materials,theme,judge:'objective',mode:'pairs or teams'});
 }
 for(const [id,d] of Object.entries(formats)){
   gameSpec(id,'guided',...d.slice(0,6),{minTime:['reverse','loop'].includes(id)?5:8,maxTime:id==='loop'?30:25,typical:id==='reverse'?8:12,minPlayers:2,maxPlayers:20,reading:id==='court'||id==='committee'?2:1,req:[[]],levels:['A2','B1','B2','C1'],autonomy:4,host:'flexible',desc:d[0],themes:[...themes]});
 }
 for(const [id,sets] of Object.entries(packs)){
   const original=prompts[id]?.general;
   prompts[id]=Object.fromEntries(themes.map((t,i)=>[t,sets[i]?split(sets[i]):original]));
   if(formats[id])delete advanced[id];
 }
 Object.assign(byId.market,{desc:'Trade supplies until everyone has what they need.',objective:'Meet every private shopping list by trading with other players.'});
 byId.wrap.objective='Recreate a hidden paper model by listening to a partner.';byId.wrap.desc=byId.wrap.objective;
 byId.market.rules[0]='You have five items and a secret shopping list. Check what you need and what you can offer.';
 byId.fish.example='Bicycle. First describe it, then say “pedals”, then mime riding it.';
 byId.taboo.example='For “apple”, avoid fruit, red and tree. Try “You can put it in a pie.”';
 byId.bluff.example='Visitors get a blue spoon. Is it a ticket or a lucky charm? Decide in secret before telling the group.';
 byId.commercial.desc='Sell an unlikely product to a specific customer in 30 seconds.';
 byId.commercial.rules=['Work in pairs. Invent two benefits and a slogan in two minutes.','Give a 30-second pitch. A customer asks one awkward question.','Answer it and ask for a decision. Swap jobs or choose a new product.'];
 byId.expert.rules=['Choose an expert. Give them 20 seconds to think.','Ask three short questions. Use one answer to make the next question.','The expert may ask a partner for help. Change expert after three questions.'];
 byId.crisis.objective='Keep your event running without letting any resource fall below zero.';
 byId.crisis.rules=['Watch supplies, energy and goodwill. Zero is safe.','Two players suggest different responses and explain the cost.','Choose one together. Change speaker after each decision.','Survive the last event. If you finish early, try to save more resources.'];
 byId.crisis.example='“We could pay for help.” “But we have only two supplies left. Let’s do it ourselves.”';
 byId.crisis.reading=2;byId.crisis.desc='Choose how to handle each problem. Protect supplies, energy and goodwill.';
 byId.feud.desc=byId.feud.objective='Guess six likely answers. The host can accept similar wording.';
 byId.mystery.reading=2;byId.mystery.rules=['Read only your own clues. Each one rules out a person, place or container.','Share one clue at a time. Ask another player what is still possible.','Choose the only person, place and container left. Explain your evidence before checking.'];
 byId.mystery.example='“It wasn’t Mia.” “So who might it be?”';
 byId.mystery.check=['Can you show your card to the group?','Yes.','No. Explain it aloud.',1];
 byId.missions.rules=['Read your mission privately. Discuss the topic together.','Try to get the response naturally. You can pass or ask for a new topic.','After five minutes, guess one mission before the reveal. Give an example if you completed yours.'];
 byId.task.rules[0]='Choose a judge. Read the task and agree who will do what. Give one instruction in English before touching the materials.';
 byId.task.rules[2]='Test the result. Explain one change you would make. Choose a winner or play without points.';
 byId.countdown.rules[0]='Read the challenge. You have 60 seconds. Take turns so everyone gets a chance.';
 byId.countdown.rules[2]='Check each condition. Ask one player to explain a choice. Pass if you prefer.';
 byId.wrap.prep='Paper, a pen, tape and a folder per pair. Fold paper to stand in for any missing object.';
 byId.wrap.rules=['One person makes a model behind a folder. The partner has the same materials.','Describe each step without showing the model. The partner can ask questions.','Compare the models. Explain one difference, then swap jobs.'];
 byId.back.desc='Describe a design to a partner who cannot see it. Compare the two grids.';
 byId.never.objective='Keep one paper structure standing as each new condition appears.';
 byId.telephone.rules[3]='After a maximum of six passes, return each sheet to its writer. Compare the first and last ideas. No drawing marks.';
}
function mystery(n,t,c,random,pick,shuffle){
 const setting=themesFor[t],size=Math.max(Math.ceil(n/3)+1,c.level==='A2'||c.challenge==='easy'?3:c.challenge==='hard'?5:4);
 const groups=[['Mia','Leo','Sam','Noor','Alex'],setting.slice(3),['bag','box','basket','case','trolley']].map(g=>shuffle(g,random).slice(0,size));
 const answer=groups.map(g=>pick(g,random)),cards=Array.from({length:n},()=>({clues:[]}));
 const clues=groups.flatMap((g,i)=>g.filter(v=>v!==answer[i]).map(v=>i===0?'It wasn’t '+v+'.':i===1?'It isn’t in the '+v+'.':'They didn’t use the '+v+'.'));
 shuffle(clues,random).forEach((v,i)=>cards[i%n].clues.push(v));
 return {caseName:'Who moved '+setting[2]+'?',groups,answer,cards,phase:'private',guesses:[null,null,null],finished:false};
}
function stage(a,r,c){
 if(!r.steps||!formats[a.id])return null;
 const part=r.part||0,d=formats[a.id],seconds=d[6+part],cue=part?d[9]:first[a.id];
 const help={
 loop:['Can you help me?','What if we …?','Keep the same words but change your tone.','Let the listener infer what changed without naming it.'],
 reverse:['They all …','It fits because …','Find a second link with a different meaning.','Find a counterexample and refine the rule.'],
 news:['I saw …','What happened next?','Separate what you saw from what you heard.','Correct the report without claiming more than you know.'],
 court:['I agree because …','It depends on …','Challenge one detail and offer a compromise.','Concede one point before defending your view.'],
 committee:['We need …','Let’s keep … because …','Explain which alternative you ruled out.','Defend a compromise from two different viewpoints.']
 };
 const challenge=help[a.id][['A2','B1','B2','C1'].indexOf(c.level)];
 return {title:r.steps[0],twist:part?r.steps[1]:'',cue,challenge,seconds,button:part?'Next round':d[8]};
}
const connections={
 christmas:[
  [['Tree decorations',['star','lights','bauble','tinsel']],['Things to wrap with',['paper','tape','ribbon','string']],['Winter clothes',['scarf','boots','gloves','coat']],['Sweet food',['cake','biscuit','chocolate','pudding']]],
  [['Pull a sleigh',['reindeer','horse','dog','pony']],['In a choir',['singer','song','music','voice']],['Table settings',['fork','plate','glass','napkin']],['Made of snow',['snowman','snowball','igloo','snowflake']]],
  [['Post a card',['stamp','address','envelope','postbox']],['In a toy shop',['doll','puzzle','kite','drum']],['At the fireplace',['log','ash','flame','smoke']],['Kitchen actions',['mix','bake','peel','slice']]]
 ],
 newyear:[
  [['Tell the time',['watch','clock','timer','sundial']],['Months',['January','March','July','December']],['Party sounds',['cheer','whistle','clap','bang']],['At a buffet',['sandwich','pizza','olives','crisps']]],
  [['Ways to travel home',['taxi','train','bus','bike']],['Units of time',['second','minute','hour','day']],['Musical instruments',['drum','guitar','flute','piano']],['Party decorations',['balloon','banner','confetti','streamer']]],
  [['Ways to contact friends',['call','text','email','visit']],['In the night sky',['star','moon','firework','planet']],['Calendar days',['Friday','Monday','Sunday','Tuesday']],['Drinks',['tea','water','juice','milk']]]
 ]
};
const focus={general:['book','pen','ruler','chair','key','bag'],christmas:['bell','star','glove','scarf','box','cake'],newyear:['clock','camera','hat','cup','phone','plate']};
function tasksByTheme(deck,t){const themed=deck.filter(k=>k.startsWith(t+'-')),ordinary=deck.filter(k=>!k.startsWith(t+'-')),out=[];while(themed.length||ordinary.length){if(themed.length)out.push(themed.shift());out.push(...ordinary.splice(0,2));}return out;}
const duration=id=>({never:240,leftovers:240,tower:240,scatter:90,alibi:120,commercial:120,photo:120,expert:20,wrap:120}[id]||60);

// Second classroom pass. Content is kept here so the offline teacher, browser
// controller and test engine use identical packs. No room/workspace migrations.
const board=s=>s.split('|').map(g=>{const [label,words]=g.split(':');return [label,words.split(',')];});
const connectionBoards={
 general:{
  easy:[
   'Classroom stationery:pen,pencil,ruler,rubber|Fruit:apple,banana,pear,peach|Furniture:chair,desk,sofa,wardrobe|Sea animals:shark,dolphin,whale,octopus',
   'Jobs:doctor,baker,pilot,plumber|Shapes:circle,square,triangle,rectangle|Weather:fog,rain,snow,hail|Kitchen appliances:kettle,oven,toaster,blender',
   'Musical instruments:piano,drum,guitar,flute|Sports:tennis,hockey,rugby,cricket|Footwear:boots,sandals,trainers,slippers|Parts of a house:kitchen,bedroom,bathroom,hallway',
   'Garden tools:spade,rake,hoe,trowel|School subjects:history,maths,geography,science|Birds:duck,owl,swan,eagle|Transport:bus,tram,taxi,train'
  ],
  hard:[
   'Things you can draw:breath,conclusion,curtain,picture|Words after book:mark,shelf,shop,case|Ways of speaking quietly:whisper,murmur,mutter,mumble|Words before line:dead,head,base,finish',
   'Words after over:time,coat,night,load|Ways to look:glance,stare,peer,gaze|Things you can miss:appointment,deadline,opportunity,train|Fabrics:cotton,wool,silk,linen',
   'Words before board:notice,black,skate,key|Words after news:paper,stand,letter,room|Words expressing uncertainty:perhaps,possibly,maybe,conceivably|Types of disagreement:dispute,clash,quarrel,argument'
  ]
 },
 christmas:{
  easy:[
   'Tree decorations:star,bauble,tinsel,angel|Wrapping supplies:paper,ribbon,tape,scissors|Winter clothes:coat,scarf,gloves,boots|Christmas dinner:turkey,potatoes,carrots,gravy',
   'Cold weather:snow,frost,ice,sleet|Toys:doll,train,kite,puzzle|At the fireplace:log,ash,flame,smoke|Things to send by post:card,parcel,letter,postcard',
   'In a choir:singer,song,voice,music|Desserts:pudding,cake,pie,ice cream|Tableware:fork,plate,glass,spoon|Winter activities:skating,skiing,sledging,snowboarding',
   'Things to wear on your head:hat,helmet,hood,crown|Sweet snacks:chocolate,biscuit,toffee,fudge|Animals that pull sleds:reindeer,horse,dog,pony|Things that glow:candle,lantern,torch,light bulb'
  ],
  hard:[
   'Words before bell:door,hand,sleigh,church|Words after snow:flake,ball,man,fall|Verbs for giving:donate,present,award,offer|Spices:cinnamon,nutmeg,clove,ginger',
   'Words after gift:wrap,shop,card,box|Expressions of gratitude:thanks,appreciation,acknowledgement,gratitude|Verbs meaning conceal:hide,mask,disguise,camouflage|Things you can light:candle,lantern,fire,torch',
   'Words before cake:fruit,sponge,cheese,cup|Words after winter:coat,sports,break,solstice|Ways to sing:hum,chant,croon,warble|Woollen clothing:jumper,cardigan,scarf,mittens'
  ]
 },
 newyear:{
  easy:[
   'Months:January,March,July,December|Units of time:second,minute,hour,day|Party sounds:cheer,clap,whistle,bang|Buffet food:sandwich,pizza,crisps,olives',
   'Transport home:taxi,train,bus,bike|Party decorations:balloon,banner,confetti,streamer|Musical instruments:drum,guitar,flute,piano|Drinks:tea,water,juice,milk',
   'Things that tell the time:watch,clock,timer,hourglass|Ways to contact people:call,text,email,visit|Days of the week:Monday,Wednesday,Friday,Sunday|In the night sky:moon,star,planet,comet',
   'People at a party:host,guest,DJ,waiter|Things to take photos with:phone,camera,tablet,webcam|New hobbies:painting,running,cooking,knitting|Party games:charades,quiz,bingo,karaoke'
  ],
  hard:[
   'Words after time:zone,keeper,table,limit|Words before year:leap,gap,school,tax|Verbs meaning start:commence,launch,initiate,begin|Verbs meaning end:conclude,terminate,finish,cease',
   'Words before party:dinner,search,political,birthday|Verbs expressing celebration:toast,applaud,cheer,congratulate|Words after mid:night,day,week,term|Things you can keep:promise,secret,diary,appointment',
   'Words before clock:alarm,wall,cuckoo,grandfather|Words after fire:works,fighter,place,fly|Verbs for planning:arrange,schedule,organise,prepare|Verbs meaning improve:refine,enhance,upgrade,polish'
  ]
 }
};
function connectionPool(theme,ctx){
 const p=connectionBoards[theme]||connectionBoards.general;
 const advanced=['B2','C1'].includes(ctx.level)&&ctx.challenge!=='easy';
 return (advanced?(ctx.challenge==='hard'?p.hard:[...p.easy,...p.hard]):p.easy).map(board);
}
const simpleStages={
 loop:[
  'You order a pizza.~The waiter brings a tiny pizza.|You want to buy a jacket.~It has six sleeves.|You ask for a room.~There is a parrot in the room.|You borrow a pen.~It writes only in red.',
  'You wrap a present.~It starts making a noise.|You buy a Christmas tree.~It is only ten centimetres tall.|You ask for a Christmas cake.~The baker has made a cake for a dog.|You look for a gift.~Everything in the shop is blue.',
  'You arrive at a party.~Everyone is wearing pyjamas.|You ask for a photo.~The camera takes a photo of the floor.|You plan a countdown.~The clock is two hours fast.|You make a New Year promise.~Your friend has made the opposite promise.'
 ],
 reverse:[
  'apple · ball · orange~a book|pencil · fork · ruler~a plate|hat · coat · scarf~a watch|bus · taxi · train~a bicycle',
  'bell · drum · piano~a star|box · bag · envelope~a cup|glove · sock · hat~a scarf|cake · biscuit · chocolate~an orange',
  'clock · watch · phone~a calendar|balloon · bubble · ball~a box|song · dance · game~a photo|party hat · crown · helmet~a scarf'
 ],
 news:[
  'A dog is waiting at the bus stop.~Its owner is the bus driver.|A school has no desks today.~The class is working in the garden.|A shop is giving away shoes.~They are for a school play.',
  'A Christmas tree is in the middle of the road.~It fell off a van.|A gift is making a strange noise.~It is a toy bird.|A choir is singing outside a closed shop.~The shopkeeper asked for a surprise.',
  'A party starts at breakfast time.~The guests work at night.|A town has two clocks with different times.~One clock is broken.|A person wears a party hat on the bus.~They are going to work at a party shop.'
 ],
 court:[
  'A student takes the last biscuit.~They have not had lunch.|A shop will not sell a toy to a child.~The toy is broken.|A friend leaves a game early.~Their bus is about to leave.',
  'A child opens a present early.~The label says it is for today.|A neighbour turns off the Christmas lights.~A bird is sleeping nearby.|A cook changes the dinner menu.~A guest cannot eat the old menu.',
  'A guest leaves before midnight.~They start work at six.|A DJ stops the music.~Someone needs to hear an important message.|A friend changes the party plan.~The room is too small.'
 ],
 committee:[
  'Plan a picnic. Food 3, drinks 2, ball 2, blanket 2, music 1.~It rains. Drop the ball or buy a tent for 2.|Plan a class party. Cake 3, games 2, music 2, drinks 2, cards 1.~The speaker breaks. Drop music or borrow a radio for 1.|Plan a day out. Bus 3, lunch 3, map 1, park 2, museum 3.~The museum is closed. Keep lunch and transport.',
  'Plan a Christmas party. Cake 3, songs 1, games 2, cards 2, tree 3.~There is no room for a tree. Keep games and cards.|Plan a gift swap. Books 3, toys 3, cards 1, snacks 2, bags 1.~No gift bags. Choose cards or books instead.|Plan a Christmas show. Music 2, chairs 3, hats 1, lights 2, posters 1.~The lights fail. Buy candles for 1 or drop the lights.',
  'Plan a New Year party. Food 3, drinks 2, music 2, games 2, hats 1.~The music stops. Keep food and games.|Plan a countdown. Clock 2, lights 2, signs 1, snacks 3, music 2.~The lights fail. Keep the clock and signs.|Plan a January club. Art 2, games 2, books 3, sport 3, tea 1.~It rains. Drop outdoor sport or move it inside for 1 extra.'
 ]
};
function stagedPool(id,theme,ctx,prior){
 const sets=simpleStages[id];if(!sets)return prior;
 const accessible=split(edition(theme,sets));
 return ctx.level==='A2'||ctx.challenge==='easy'?accessible:[...new Set([...prior,...accessible])];
}
const extraTasks={
 general:[
 ['Communication',60,'Choose a classroom object. Describe it with three clues. A partner guesses; then swap.','One point if each partner guesses within three clues. Do not name or point at the object.',[]],
 ['Logic',90,'Choose three classroom objects. Find a new use for each. Your partner must explain which idea is best.','Three different objects and three different uses. Each partner gives a reason.',[]],
 ['Construction',120,'Fold a paper bridge for a pencil. Tell your partner what to change before the second attempt.','Pencil stays above the desk for five seconds. No holding the bridge.',['paper']]
 ],
 christmas:[
 ['Communication',60,'Describe an imaginary present without saying its name. A partner asks two questions, then guesses. Swap.','Both partners ask two questions and make a guess.',[]],
 ['Memory',90,'Create a Christmas shopping list together: each person adds a new item and repeats the whole list.','One point for each item repeated in the right order. No writing.',[]],
 ['Construction',120,'Make a paper gift bag that can hold two small paper balls. Explain each fold to a partner.','Bag holds both balls without being held for five seconds.',['paper']]
 ],
 newyear:[
 ['Communication',60,'Invite your partner to a party. They must ask for the time, the place and what to bring. Swap.','Both partners ask for and remember all three details.',[]],
 ['Memory',90,'One player names five things to do next year. A partner repeats them in reverse order. Then swap.','One point per item in the right position. No writing.',[]],
 ['Construction',120,'Fold a party hat for a pencil. Tell a partner how to copy it without seeing yours.','Both hats stay on their pencils for five seconds.',['paper']]
 ]
};
const extraPolls={
 general:['Something people do when waiting for a bus|Check their phone|Look at the road|Talk|Read|Listen to music|Sit down','Something you might find in a school bag|Book|Pen|Pencil|Ruler|Lunch|Notebook','Something you do when it starts to rain|Open an umbrella|Put on a coat|Run|Go inside|Close windows|Check the weather','A place where you should be quiet|Library|Cinema|Hospital|Classroom|Museum|Theatre'],
 christmas:['A smell you might notice at Christmas|Cinnamon|Orange|Pine|Chocolate|Ginger|Roast dinner','Something you might hear at a Christmas party|Music|Singing|Laughter|Bells|Talking|Clapping','A reason a present might be hard to find|Too expensive|Sold out|Wrong size|Too far away|Too late|No idea what to buy','Something you could make as a gift|Card|Cake|Scarf|Picture|Biscuits|Bracelet'],
 newyear:['A reason to stay up late|Party|Film|Friends|Work|Travel|Fireworks','Something people might start in January|A course|A new job|A hobby|Exercise|A diary|A savings plan','Something that helps people remember a date|Calendar|Phone|Diary|Reminder|Note|Invitation','Something people do the day after a party|Sleep|Clean|Eat leftovers|Call friends|Look at photos|Rest']
};
function installSecondPass(args){
 install(args);
 const {byId,tasks}=args;
 for(const t of themes)for(const [i,[cat,sec,task,test,materials]] of extraTasks[t].entries())
  tasks.push({id:t+'-second-'+i,cat,sec,task,test,materials,theme:t,judge:'objective',mode:'pairs or teams'});
 for(const t of themes)polls[t]=[...polls[t],...extraPolls[t].filter(p=>!polls[t].includes(p))];
 // Existing task IDs remain valid for saved decks.
 Object.assign(byId.task,{maxPlayers:12,autonomy:4,prep:'Choose a student timekeeper. In groups of 6–12, form teams of 2–4. Use only the materials shown; swap the timekeeper each task.'});
 byId.task.rules=['Read the task aloud. Agree on a plan; everyone gives one idea.','Start the timer. Teams work at the same time.','Reveal the test. Teams check each other’s result and give one reason.','Choose a winner or play without points. Rotate roles for the next task.'];
 Object.assign(byId.connections,{prep:'One shared board. In a group of 6 or more, discuss in pairs first. Rotate the player who submits a group.',rules:['Choose four words with one shared link. Say the link aloud before submitting.','A correct group reveals its link. A wrong group costs one of four attempts.','If you are one away, discuss which word to swap.','Solve four groups together. Change the speaker after each attempt.'],example:'Apple, banana, pear, peach: types of fruit.',support:['These are all …','This word also means …','It can go before …','Let’s swap … for …']});
 Object.assign(byId.feud,{prep:'Choose two teams and a student host. The host checks answers privately. Rotate the host between questions. The points are game values, not survey results.',rules:['Teams alternate. Give one answer aloud after ten seconds of discussion.','The host accepts equivalent wording from the private answer list.','A repeated answer does not count: offer a different one.','Reveal an answer or mark a miss. After three misses or six answers, change question and host.']});
 Object.assign(byId.dice,{rules:['Roll: a 1 loses all unbanked movement and passes the turn.','For any other roll, complete the short challenge to earn that roll’s spaces.','If you pass or fail, lose only this roll. If you have no unbanked spaces, the next team plays.','Bank your spaces or risk another roll. First to 24 wins. Rotate the speaker.'],example:'Roll 4, name three round things, then bank four spaces or risk another roll. If you fail with nothing banked, the next team plays.'});
 // Keep each pair or small group speaking simultaneously rather than one long plenary.
 Object.assign(byId.news,{prep:'Pairs: reporter and witness. Groups of three or four add a presenter and fact-checker. Everyone speaks; swap roles each round.'});
 Object.assign(byId.court,{prep:'Pairs argue opposite sides. In groups of three or four, add a chair and witness. All groups discuss at once; swap sides after the reveal.'});
 Object.assign(byId.committee,{prep:'Pairs or teams of 3–4. Give each person an item to defend. One checks the total; rotate that job each round.'});
 Object.assign(byId.reverse,{prep:'Pairs or groups of three. Each person suggests a link before the group chooses one; swap the first speaker each round.'});
 Object.assign(byId.loop,{prep:'Pairs play at the same time. If there is one extra student, they ask a follow-up question and swap in next round.'});
}

const api={connections,connectionPool,stagedPool,focus,tasksByTheme,duration,install:installSecondPass,title,brief,mystery,stage,formats,topics,stories,polls,incidents,bids,extraDice,split,themesFor};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else root.ADEditions=api;
})(globalThis);
