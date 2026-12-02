import type { Schema, Struct } from '@strapi/strapi';

export interface ScheduleWorkingHours extends Struct.ComponentSchema {
  collectionName: 'components_schedule_working_hours';
  info: {
    description: 'One working shift on a weekday (clinic local time)';
    displayName: 'Working hours';
  };
  attributes: {
    from: Schema.Attribute.String & Schema.Attribute.Required;
    to: Schema.Attribute.String & Schema.Attribute.Required;
    weekday: Schema.Attribute.Enumeration<
      [
        'monday',
        'tuesday',
        'wednesday',
        'thursday',
        'friday',
        'saturday',
        'sunday',
      ]
    > &
      Schema.Attribute.Required;
  };
}

declare module '@strapi/strapi' {
  export namespace Public {
    export interface ComponentSchemas {
      'schedule.working-hours': ScheduleWorkingHours;
    }
  }
}
