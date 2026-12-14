window.highlights={
  "wp-refrigeration.repeat": {
    "title": "Where did E124 go?",
    "text": "E124 gets picked for all 5,555 source tokens twice. On the third visit to the same layer, just 15.",
    "tip": "The router picks 8 of 128 frozen experts per token. Open All 128 at L17 and compare P1a with P1b. As E124 drops, E118 rises from 535 to 4,822 picks."
  },
  "wp-halley-s-comet.agree": {
    "title": "Who breaks ranks on “79 years”?",
    "text": "Ters-5passD2 shares no picks with any other reader on “79”. On “years” it matches all eight with Ters-Blap and Ters-5pass.",
    "tip": "Only Ters-5passD2 wrote this draft. At L17 P2, step forward one prediction below the braid. On “years” all four readers also give their highest paragraph share to ¶14."
  },
  "wp-airbus-a380.attention": {
    "title": "Where did the barge trip start?",
    "text": "Before “tail”, 62.3% of attention goes to the paragraph placing the transfer in Bordeaux. The draft says Cádiz.",
    "tip": "Read ¶21, then open View output. The ship goes from Cádiz to Bordeaux. The draft says “barges then took the belly and tail sections from Cádiz to Langon.” High attention didn’t prevent the error."
  },
  "wp-intel-4004.weight": {
    "title": "How does seventh beat first?",
    "text": "On “chip”, E64 ranks seventh by gate score and seventh by mix weight, yet first by weighted output size.",
    "tip": "Trace E64 from left to right. Its raw output norm of 23.87 lifts it above E55 by just 21.07 to 20.96 after weighting. Magnitude doesn’t tell us which term changed the answer."
  },
  "wp-ligo.refine": {
    "title": "What did the final eight hide?",
    "text": "On “gravitational”, iRou swaps E108 for E42. Sink feedback brings E108 back within the same visit.",
    "tip": "Inspect the cutoff below the chart. E108 finishes eighth and E42 ninth. Of 41 sets changed by iRou at L17 P1b, 12 were single swaps reversed by sink feedback."
  },
  "wp-espresso.settle": {
    "title": "When do all eight picks stick?",
    "text": "Before “65” in “65 mg”, one visit replaces every expert. The next keeps all eight in a different order.",
    "tip": "Over the whole draft at L17, retention goes from 27.1% to 95.0%. Compare P1a → P1b with P1b → P1c. On “65”, you’ll find the same 0 then 8 retained at L6 and L10."
  },
  "wp-machu-picchu.plot": {
    "title": "Did Stock already pick E48 in charts?",
    "text": "Ters-5passD2 picks E48 on 58.0% of bar chart predictions and 0.7% of bullet text. For I2m-stock it’s 44.9% versus 0.5%.",
    "tip": "“bar” is already selected. Under Visit history, choose I2m-stock instead of Ters-5passD2. Both show “E48 picked” at L10 P2. This pattern predates Tersheet training; it doesn’t prove E48 specializes in charts."
  },
  "wp-airbus-a380.token": {
    "title": "Who still matches on “aircraft”?",
    "text": "I2m-stock and Ters-5passD2 share eight picks, then seven, then just E73. Both put that last match in sixth place.",
    "tip": "Compare the three aligned stages at L17. Pin E73 at Final, then find “aircraft” at position 1,252. The same tokenizer ID has all eight picks in common there.",
    "compactTip": "Compare Opening, Middle entry and Final at L17. Pin E73 in the final column and trace it across visits. Compare P2 with P2, even though the right side has two extra visits."
  },
  "wp-bicycle.attention": {
    "title": "Does a repeated line get the same attention?",
    "text": "Before “tube” in “down tube”, the article gets 78.4% of attention. When the passage repeats, it gets 9.5%.",
    "tip": "In Other predictions, switch from 626 to 1,218. Both occurrences sit inside identical 65-token spans, but their longer histories differ. Attention alone can’t establish copying.",
    "compactTip": "The second “tube” is outside this Footnotes excerpt. Check the Ters-5passD2 article share in Four readers at L17 Opening. The two occurrences share a 65-token passage, but their longer histories differ."
  },
  "wp-spinning-jenny.plot": {
    "title": "Can identical totals hide different picks?",
    "text": "I2m-stock and Ters-5passD2 each pick E48 on 46 of 141 timeline predictions. Only 34 of those hits coincide.",
    "tip": "Select “events” at prediction 237, then choose I2m-stock under Visit history. At L10 P2, Ters-5passD2 picks E48 on “events”; I2m-stock picks it on the closing quote instead."
  },
  "wp-intel-4004.agree": {
    "title": "Same five passes, same picks?",
    "text": "Ters-5pass and Ters-5passD2 share no picks on “20”. Step to “additional” and all eight match, even in order.",
    "tip": "Compare before and after preference training, holding draft and depth fixed. Step to “additional”. Even with identical expert order, E99’s weighted norm differs: 84.59 versus 86.87."
  },
  "wp-papermaking.refine": {
    "title": "How many iRou changes survive?",
    "text": "On the opening visit, iRou changes just two of 2,380 sets. Both admit E72. Sink feedback reverses both.",
    "tip": "Follow E110 on “rag” at L17 P0. Only two iRou swaps occur in the article, yet eleven other sets change at the sink step alone."
  },
  "wp-glassblowing.agree": {
    "title": "Can one word split four readers?",
    "text": "Inside “reheats”, Ters-Blap and Ters-5passD2 share eight picks on “re”, none on “heat” and seven on “s”.",
    "tip": "Step back one prediction, then forward twice. On “heat”, all four readers give ¶20 the highest paragraph share, even though Ters-5passD2 shares no picks with the other three."
  },
  "wp-emperor-penguin.attention": {
    "title": "What does the 24-head average hide?",
    "text": "Before “mate”, the article gets 75.3% of attention on average. One head gives it 99.97%, another just 0.92%.",
    "tip": "Select heads 6 and 13 below the fan. Those percentages refer to the entire article. The separate 58.1% for ¶40 is one paragraph’s share averaged over all 24 heads."
  },
  "wp-papermaking.weight": {
    "title": "Can the mixer overturn the raw ranking?",
    "text": "On “paper”, fourth pick E89 gets the largest mix weight. Its weighted output is 7.38 times the gate leader’s.",
    "tip": "Compare E125, which leads by raw norm, with E89. After multiplying by its mixer coefficient, E89 measures 165.11 versus 22.36 for gate leader E105. This measures magnitude, not causal effect."
  },
  "wp-electric-generator.plot": {
    "title": "Which draft actually has a timeline?",
    "text": "Only seed 17 declares a plot. On its nine-event timeline, Ters-5passD2 picks E48 for 75 of 215 predictions.",
    "tip": "Compare seeds 17, 42 and 73. The latter two have no plot region to count. An absent declaration differs from a plot with zero E48 picks.",
    "compactTip": "Compare seed 17 with 42. Seed 42 has no plot region to count. An absent declaration differs from a plot with zero E48 picks."
  }
};
