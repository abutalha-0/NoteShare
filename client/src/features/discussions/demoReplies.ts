// Replies from the static design reference.
export const discussionExamples: Record<string, { id: string; parentId: string; author: string; time: string; text: string }[]> = {
  "d1": [
    {
      "id": "d1-r1",
      "parentId": "original",
      "author": "Nadia Rahman",
      "time": "3 HOURS AGO",
      "text": "Check whether the consumer calls wait while still holding the buffer mutex. The wait should release that mutex atomically."
    },
    {
      "id": "d1-r2",
      "parentId": "d1-r1",
      "author": "Liam Carter",
      "time": "2 HOURS AGO",
      "text": "That was it. I had the condition variable in the right place but kept a second lock around the whole loop."
    }
  ],
  "d2": [
    {
      "id": "d2-r1",
      "parentId": "original",
      "author": "Emily Zhang",
      "time": "20 HOURS AGO",
      "text": "Imagine the vector staying fixed while you change the ruler and axes used to describe it. The coordinates change; the vector does not."
    },
    {
      "id": "d2-r2",
      "parentId": "d2-r1",
      "author": "Sophia Chen",
      "time": "18 HOURS AGO",
      "text": "The ruler analogy is exactly what I was missing. Thank you."
    }
  ],
  "d4": [
    {
      "id": "d4-r1",
      "parentId": "original",
      "author": "Priya Shah",
      "time": "2 DAYS AGO",
      "text": "Picture stepping downhill. A tiny learning rate takes many careful steps; a large one may jump across the valley."
    },
    {
      "id": "d4-r2",
      "parentId": "d4-r1",
      "author": "Maya Chen",
      "time": "1 DAY AGO",
      "text": "That makes the oscillation in my graph much clearer."
    }
  ]
};
