"""Wire representation of academic directory records."""


def serialize(resource, item):
    data = {'id': str(item.id), 'name': item.name, 'is_active': item.is_active}
    if resource == 'subjects':
        data['slug'] = item.slug
    else:
        data['code'] = item.code
    if resource == 'departments':
        data['university'] = {'id': str(item.university_id), 'code': item.university.code, 'name': item.university.name}
        data['discipline'] = {'id': str(item.discipline_id), 'code': item.discipline.code, 'name': item.discipline.name}
    elif resource == 'courses':
        data['department'] = {'id': str(item.department_id), 'code': item.department.code, 'name': item.department.name}
        data['subject'] = {'id': str(item.subject_id), 'slug': item.subject.slug, 'name': item.subject.name}
        data['university'] = {'id': str(item.department.university_id), 'code': item.department.university.code, 'name': item.department.university.name}
    return data
