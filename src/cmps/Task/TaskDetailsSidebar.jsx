import { svgService } from '../../services/svg.service'
import { MemberPicker } from '../DynamicPickers/Pickers/MemberPicker'
import { LabelPicker } from '../DynamicPickers/Pickers/LabelPicker'
import { DatePicker } from '../DynamicPickers/Pickers/DatePicker'
import { ChecklistPicker } from '../DynamicPickers/Pickers/ChecklistPicker'
import { CoverPicker } from '../DynamicPickers/Pickers/CoverPicker'

// picker: null = not implemented yet
const PICKERS = [
    { icon: 'memberIcon', label: 'Members', picker: MemberPicker },
    { icon: 'labelsIcon', label: 'Labels', picker: LabelPicker },
    { icon: 'datesIcon', label: 'Dates', picker: DatePicker },
    { icon: 'checklistIcon', label: 'Checklist', picker: ChecklistPicker },
    { icon: 'coverIcon', label: 'Cover', picker: CoverPicker },
    { icon: 'attachmentIcon', label: 'Attachment', picker: null },
    { icon: 'customFieldIcon', label: 'Custom Fields', picker: null },
]

function getActionButtons(isArchived) {
    return [
        isArchived
            ? { icon: 'archiveIcon', label: 'Restore', action: 'restore' }
            : { icon: 'archiveIcon', label: 'Archive', action: 'archive' },
        { icon: 'deleteIcon', label: 'Delete', action: 'delete' },
        { icon: 'shareIcon', label: 'Share', action: 'share' },
    ]
}

export function TaskDetailsSidebar({ isArchived, onOpenPicker, onAction }) {
    return (
        <aside className="task-sidebar">
            <ul className="features">
                <li>
                    {PICKERS.map(({ icon, label, picker }) => (
                        <button key={label} onClick={(ev) => onOpenPicker(picker, label, ev)}>
                            <img src={svgService[icon]} alt={label} />
                            <span>{label}</span>
                        </button>
                    ))}
                </li>
            </ul>

            <ul className="actions">
                <hgroup>
                    <h4>Actions</h4>
                </hgroup>
                <li>
                    {getActionButtons(isArchived).map(({ icon, label, action }) => (
                        <button
                            key={label}
                            onClick={() => onAction(action)}
                            className="action-button"
                            title={label}
                        >
                            <img src={svgService[icon]} alt={label} />
                            <span>{label}</span>
                        </button>
                    ))}
                </li>
            </ul>
        </aside>
    )
}
