"""Fictional study material for the four opted-in local demo profiles."""

PEOPLE = {
    'rafirch007@gmail.com': {
        'name': 'Rafi Rahman Chowdhury', 'university': 'BUBT', 'department': 'CSE',
        'bio': 'CSE student sharing concise programming revision notes.',
        'interests': ('Programming', 'Algorithms', 'Problem solving'),
        'note': {
            'course': 'CSE111', 'kind': 'study_guide',
            'title': 'Structured Programming: loops, functions and arrays',
            'short_description': 'A compact CSE 111 revision sheet with small C examples and a practice task.',
            'detail_description': 'Demo study note for introductory structured programming.',
            'pdf': 'rafi-structured-programming.pdf',
            'sections': (
                ('Loops', ('Use a for loop when the number of iterations is known.',
                           'Use a while loop when a condition controls repetition.',
                           'Check that the loop variable moves toward termination.')),
                ('Functions', ('Give each function one clear task.',
                               'Pass values as parameters and return computed results.',
                               'Keep input/output separate from calculation where possible.')),
                ('Arrays', ('An array stores values of the same type in contiguous positions.',
                            'Valid indexes for an array of length n are 0 through n - 1.',
                            'Check bounds before reading or writing an element.')),
            ),
            'practice': 'Write a function that returns the largest value in an integer array. Test empty and single-element cases.',
        },
        'discussion': ('How do you practise tracing loops?',
                       'I can write a loop, but tracing nested loops by hand still takes time. What method helps you check each iteration?'),
    },
    'sheikhdristyahmed@gmail.com': {
        'name': 'Sk Dristy Ahmed', 'university': 'DU', 'department': 'STAT',
        'bio': 'Statistics student interested in clear explanations and worked examples.',
        'interests': ('Statistics', 'Probability', 'Data analysis'),
        'note': {
            'course': 'STAT-H-101', 'kind': 'lecture_notes',
            'title': 'Introduction to Statistics: centre and spread',
            'short_description': 'Worked definitions of mean, median, range and standard deviation for STAT-H-101.',
            'detail_description': 'Demo lecture summary with a small numerical example.',
            'pdf': 'dristy-introduction-to-statistics.pdf',
            'sections': (
                ('Describe a dataset', ('Mean: add the observations and divide by their count.',
                                        'Median: sort the observations and find the middle value.',
                                        'Range: subtract the smallest value from the largest.')),
                ('Worked example', ('For 2, 4, 4, 6, 9, the mean is 5 and the median is 4.',
                                    'The range is 9 - 2 = 7.',
                                    'The mean can move strongly when one value is unusually large.')),
                ('Spread', ('Variance averages squared deviations from the mean.',
                            'Standard deviation is the square root of variance.',
                            'Always state whether you use a sample or population formula.')),
            ),
            'practice': 'Compute the mean and median of 3, 5, 5, 7, 20. Explain which is more representative and why.',
        },
        'discussion': ('When is median more useful than mean?',
                       'I am comparing datasets with a few very large values. How do you decide which centre to report?'),
    },
    'protiva@gmail.com': {
        'name': 'Tasnim Ahmed Protiva', 'university': 'BUBT', 'department': 'EEE',
        'bio': 'EEE student collecting circuit explanations and exam revision material.',
        'interests': ('Circuits', 'Electronics', 'Mathematics'),
        'note': {
            'course': 'EEE101', 'kind': 'exam_prep',
            'title': 'Electrical Circuits I: Ohm’s law and Kirchhoff’s laws',
            'short_description': 'Circuit-law reminders and a simple resistor example for EEE 101.',
            'detail_description': 'Demo exam revision note for basic circuit analysis.',
            'pdf': 'protiva-electrical-circuits.pdf',
            'sections': (
                ('Ohm\'s law', ('Voltage across a resistor equals current multiplied by resistance: V = I x R.',
                                'Use volts, amperes and ohms consistently.',
                                'A 6 ohm resistor carrying 2 A has a 12 V drop.')),
                ('Kirchhoff\'s laws', ('At a node, total current entering equals total current leaving (KCL).',
                                      'Around a closed loop, the signed voltage changes sum to zero (KVL).',
                                      'Choose a direction and keep its sign convention throughout.')),
                ('Series resistors', ('Series resistances add: R_total = R_1 + R_2 + ...',
                                      'The same current passes through every series element.',
                                      'Voltage divides in proportion to resistance.')),
            ),
            'practice': 'A 12 V source drives 2 ohm and 4 ohm resistors in series. Find the current and each voltage drop.',
        },
        'discussion': ('Checking signs in a KVL equation',
                       'When walking around a loop, I sometimes reverse a voltage sign. What is your reliable check?'),
    },
    'amitsarkar.dev.bd@gmail.com': {
        'name': 'Amit Sarkar', 'university': 'DU', 'department': 'CSE',
        'bio': 'CSE student sharing practical database and software design notes.',
        'interests': ('Databases', 'Software design', 'Web development'),
        'note': {
            'course': 'CSE2201', 'kind': 'study_guide',
            'title': 'Database Management System: keys and normalization',
            'short_description': 'A CSE 2201 guide to primary keys, foreign keys and first three normal forms.',
            'detail_description': 'Demo study guide with a course-registration example.',
            'pdf': 'amit-database-management.pdf',
            'sections': (
                ('Keys', ('A primary key uniquely identifies each row.',
                          'A foreign key links a row to a key in another table.',
                          'Choose stable identifiers rather than values likely to change.')),
                ('Normalization', ('1NF: store atomic values and avoid repeating groups.',
                                   '2NF: remove partial dependencies on a composite key.',
                                   '3NF: remove non-key attributes that depend on other non-key attributes.')),
                ('Example', ('Separate Student, Course and Enrollment into three tables.',
                             'Enrollment can reference student_id and course_id.',
                             'Store each course title once in Course, not in every enrollment row.')),
            ),
            'practice': 'Sketch Student, Course and Enrollment tables with primary and foreign keys.',
        },
        'discussion': ('How would you model course enrollment?',
                       'I am choosing between one table with repeated course names and separate Student, Course and Enrollment tables.'),
    },
}


def extra_note(course, kind, title, summary, filename, sections, practice):
    return {
        'course': course, 'kind': kind, 'title': title,
        'short_description': summary,
        'detail_description': 'Demo study note with a short worked example and practice prompt.',
        'pdf': filename, 'sections': sections, 'practice': practice,
    }


EXTRA_NOTES = {
    'rafirch007@gmail.com': (
        extra_note('CSE121', 'lecture_notes', 'Object Oriented Programming: classes and objects',
                   'A CSE 121 introduction to classes, constructors and encapsulation.',
                   'rafi-oop-classes.pdf', (
                       ('Model a class', ('A class groups related data and methods.',
                                          'An object is one instance with its own state.')),
                       ('Construction and access', ('A constructor initializes a valid object.',
                                                    'Keep internal state private and expose useful operations.')),
                   ), 'Model a BankAccount class with deposit and balance methods. What must never become negative?'),
        extra_note('CSE231', 'study_guide', 'Data Structures: stacks and queues',
                   'Core operations and use cases for the two linear structures in CSE 231.',
                   'rafi-stacks-queues.pdf', (
                       ('Stack', ('Last in, first out: push adds and pop removes the top item.',
                                  'Use a stack for undo history or nested expression checks.')),
                       ('Queue', ('First in, first out: enqueue adds and dequeue removes the front item.',
                                  'Use a queue when work must be handled in arrival order.')),
                   ), 'Trace the contents after push A, push B, pop, push C; repeat using a queue.'),
        extra_note('CSE111', 'problem_set', 'Structured Programming: tracing array functions',
                   'Practice tracing array indexes, loops and return values in CSE 111.',
                   'rafi-array-tracing.pdf', (
                       ('Trace safely', ('Write the index and current value for every loop iteration.',
                                        'Check the condition before the first and after the last iteration.')),
                       ('Test boundaries', ('Try an array with one element before larger cases.',
                                            'Do not access index n in an array of length n.')),
                   ), 'Trace a function that sums [3, 1, 4]. List index, value and running total at each step.'),
    ),
    'sheikhdristyahmed@gmail.com': (
        extra_note('STAT-H-102', 'study_guide', 'Probability: events and conditional probability',
                   'A concise STAT-H-102 guide to event rules and conditional probability.',
                   'dristy-probability.pdf', (
                       ('Event rules', ('For disjoint events A and B, P(A or B) = P(A) + P(B).',
                                        'In general, subtract P(A and B) to avoid double counting.')),
                       ('Conditioning', ('P(A given B) = P(A and B) / P(B) when P(B) > 0.',
                                         'Conditioning changes the sample space to outcomes in B.')),
                   ), 'A bag has 3 red and 2 blue balls. Without replacement, find P(second red given first red).'),
        extra_note('STAT-H-105', 'lecture_notes', 'Calculus: derivatives and turning points',
                   'Derivative rules and a small turning-point example for STAT-H-105.',
                   'dristy-calculus.pdf', (
                       ('Differentiate', ('The derivative of x^n is n x^(n-1).',
                                          'Differentiate each term of a sum separately.')),
                       ('Turning points', ('Solve f\'(x) = 0 for stationary points.',
                                           'Check the sign of f\' around each point to classify it.')),
                   ), 'For f(x) = x^2 - 4x + 1, find its stationary point and classify it.'),
        extra_note('STAT-H-106', 'problem_set', 'Linear Algebra: matrices and systems',
                   'Matrix multiplication and two-equation systems for STAT-H-106.',
                   'dristy-linear-algebra.pdf', (
                       ('Matrices', ('An m by n matrix can multiply an n by p matrix.',
                                     'Each output entry is a row-column dot product.')),
                       ('Linear systems', ('Write the equations as A x = b.',
                                           'Use elimination to solve while preserving equivalent equations.')),
                   ), 'Solve x + y = 5 and 2x - y = 1 by elimination; verify the answer.'),
    ),
    'protiva@gmail.com': (
        extra_note('EEE103', 'lecture_notes', 'Electrical Circuits II: capacitors and transients',
                   'Capacitor behaviour and first-order RC timing for EEE 103.',
                   'protiva-rc-transients.pdf', (
                       ('Capacitors', ('A capacitor stores energy in an electric field.',
                                       'Its voltage cannot jump instantaneously in an ideal circuit.')),
                       ('RC response', ('The time constant of a simple RC circuit is tau = R x C.',
                                        'After one time constant, a charging capacitor reaches about 63 percent of its final voltage.')),
                   ), 'Find tau for R = 10 kohm and C = 100 microfarads. What does tau describe?'),
        extra_note('EEE301', 'study_guide', 'Signals and Systems: convolution basics',
                   'A short EEE 301 guide to linear systems, impulse response and convolution.',
                   'protiva-signals-systems.pdf', (
                       ('System properties', ('A linear system obeys superposition.',
                                              'A time-invariant system behaves the same after an input shift.')),
                       ('Convolution', ('The impulse response describes an LTI system.',
                                        'Output is the convolution of input with impulse response.')),
                   ), 'For a two-tap moving average, explain how the current and previous samples form one output sample.'),
        extra_note('EEE371', 'exam_prep', 'Power System II: voltage regulation',
                   'An EEE 371 revision sheet on voltage regulation and power losses.',
                   'protiva-power-systems.pdf', (
                       ('Voltage regulation', ('Compare receiving-end voltage at no load and full load.',
                                               'Large voltage changes can affect connected equipment.')),
                       ('Losses', ('Resistive line loss grows with I^2 R.',
                                   'Reducing current for a given power can reduce resistive losses.')),
                   ), 'If line current doubles while resistance stays fixed, by what factor does I^2 R loss change?'),
    ),
    'amitsarkar.dev.bd@gmail.com': (
        extra_note('CSE2101', 'study_guide', 'Algorithms: binary search and complexity',
                   'A CSE 2101 revision sheet on sorted input, search invariants and O(log n).',
                   'amit-binary-search.pdf', (
                       ('Binary search', ('The input must be sorted under the same comparison rule.',
                                          'Compare the middle element and discard one half of the range.')),
                       ('Complexity', ('The remaining search range halves after each comparison.',
                                       'That gives logarithmic time and constant extra space in an iterative form.')),
                   ), 'Trace binary search for 7 in [1, 3, 5, 7, 9, 11]. Record low, mid and high.'),
        extra_note('CSE3101', 'lecture_notes', 'Software Engineering: requirements and tests',
                   'Turning user needs into testable requirements for CSE 3101.',
                   'amit-requirements-testing.pdf', (
                       ('Requirements', ('Describe observable behaviour in plain language.',
                                         'Specify inputs, outputs and important failure cases.')),
                       ('Tests', ('A test should show a useful contract or catch a realistic failure.',
                                  'Cover both the normal path and key edge cases.')),
                   ), 'Write one testable requirement for uploading a PDF, then list two failure cases.'),
        extra_note('CSE3201', 'exam_prep', 'Computer Network: TCP and HTTP essentials',
                   'A compact CSE 3201 summary of reliable transport and web requests.',
                   'amit-tcp-http.pdf', (
                       ('TCP', ('TCP provides ordered, reliable byte-stream delivery.',
                                'Sequence numbers and acknowledgements help detect lost data.')),
                       ('HTTP', ('A client sends a request and receives a response with a status code.',
                                 'HTTP semantics sit above the transport connection.')),
                   ), 'Explain what a browser can do after receiving an HTTP 404 response.'),
    ),
}

# Each entry uses only the four demo accounts. The first email is the actor.
REPLIES = (
    ('amitsarkar.dev.bd@gmail.com', 'rafirch007@gmail.com', 'I write the loop variables in a small table and update one row per iteration.'),
    ('protiva@gmail.com', 'rafirch007@gmail.com', 'For nested loops, I finish one inner-loop trace before moving the outer counter.'),
    ('rafirch007@gmail.com', 'sheikhdristyahmed@gmail.com', 'I would use the median when a few outliers pull the mean far from most observations.'),
    ('amitsarkar.dev.bd@gmail.com', 'sheikhdristyahmed@gmail.com', 'Reporting both values can make the effect of outliers easy to see.'),
    ('sheikhdristyahmed@gmail.com', 'protiva@gmail.com', 'I mark every rise and drop on the diagram before writing the equation.'),
    ('rafirch007@gmail.com', 'protiva@gmail.com', 'Checking the result against total source voltage catches many sign mistakes.'),
    ('protiva@gmail.com', 'amitsarkar.dev.bd@gmail.com', 'The separate tables would avoid repeating a course title for every student.'),
    ('sheikhdristyahmed@gmail.com', 'amitsarkar.dev.bd@gmail.com', 'Enrollment can hold the relationship and any semester-specific details.'),
)

COMMENTS = (
    ('amitsarkar.dev.bd@gmail.com', 'rafirch007@gmail.com', 'The array bounds reminder is useful. I always test the first and last index.'),
    ('rafirch007@gmail.com', 'sheikhdristyahmed@gmail.com', 'The small dataset makes the mean versus median difference clear.'),
    ('sheikhdristyahmed@gmail.com', 'protiva@gmail.com', 'The sign-convention step helped me check my loop equation.'),
    ('protiva@gmail.com', 'amitsarkar.dev.bd@gmail.com', 'The enrollment example makes the table split easy to remember.'),
)

LIKES = (
    ('amitsarkar.dev.bd@gmail.com', 'rafirch007@gmail.com'),
    ('rafirch007@gmail.com', 'sheikhdristyahmed@gmail.com'),
    ('sheikhdristyahmed@gmail.com', 'protiva@gmail.com'),
    ('protiva@gmail.com', 'amitsarkar.dev.bd@gmail.com'),
)

SAVES = (
    ('rafirch007@gmail.com', 'amitsarkar.dev.bd@gmail.com'),
    ('sheikhdristyahmed@gmail.com', 'protiva@gmail.com'),
    ('protiva@gmail.com', 'rafirch007@gmail.com'),
    ('amitsarkar.dev.bd@gmail.com', 'sheikhdristyahmed@gmail.com'),
)
