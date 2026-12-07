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
