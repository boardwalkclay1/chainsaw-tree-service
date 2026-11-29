window.loadGearGuide = async () => {

const chapters = [

{
title:"Course Index",
file:"index.txt"
},

{
title:"Chapter 1 - Spikes",
file:"chapter-01-spikes.txt",
checklist:"checklist/spike.txt",
quiz:"quiz/spike.txt"
},

{
title:"Chapter 2 - Harness Systems",
file:"chapter-02-harness.txt",
checklist:"checklist/harness.txt",
quiz:"quiz/harness.txt"
},

{
title:"Chapter 3 - Buckstraps",
file:"chapter-03-buckstrap.txt",
checklist:"checklist/buckstrap.txt",
quiz:"quiz/buckstrap.txt"
},

{
title:"Chapter 4 - Lifelines",
file:"chapter-04-lifeline.txt",
checklist:"checklist/lifeline.txt",
quiz:"quiz/lifeline.txt"
},

{
title:"Chapter 5 - Carabiners",
file:"chapter-05-carabiners.txt",
checklist:"checklist/carabiners.txt",
quiz:"quiz/carabiners.txt"
},

{
title:"Chapter 6 - Rigging Rope",
file:"chapter-06-rigging-rope.txt",
checklist:"checklist/rigging-rope.txt",
quiz:"quiz/rigging-rope.txt"
},

{
title:"Chapter 7 - Equipment Inspection",
file:"chapter-07-equipment-inspection.txt",
checklist:"checklist/equipment.txt",
quiz:"quiz/equipment.txt"
},

{
title:"Chapter 8 - Field Applications",
file:"chapter-08-field-applications.txt",
checklist:"checklist/field-applications.txt",
quiz:"quiz/field-applications.txt"
},

{
title:"Chapter 9 - Common Mistakes",
file:"chapter-09-common-mistakes.txt",
checklist:"checklist/common-mistakes.txt",
quiz:"quiz/common-mistakes.txt"
},

{
title:"Chapter 10 - Final Review",
file:"chapter-10-final-review.txt",
checklist:"checklist/final-review.txt",
quiz:"quiz/final-exam.txt"
},

{
title:"Course Completion",
file:"course-completion.txt"
}

];

const BASE =
"/climbing-class/public/guides/txt/gear/";

await loadTextFile(
"/climbing-class/public/guides/txt/shared.txt",
"Academy Introduction"
);

for(const chapter of chapters){

await loadTextFile(
BASE + chapter.file,
chapter.title
);

if(chapter.checklist){

await loadTextFile(
BASE + chapter.checklist,
`${chapter.title} Checklist`
);

}

if(chapter.quiz){

await loadTextFile(
BASE + chapter.quiz,
`${chapter.title} Quiz`
);

}

}

await loadTextFile(
"/climbing-class/public/guides/txt/glossary.txt",
"Glossary"
);

};
