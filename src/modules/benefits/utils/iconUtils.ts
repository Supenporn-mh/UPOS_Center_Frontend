import * as Icons from 'lucide-vue-next'
import { h, type VNode } from 'vue'

export const renderIcon = (iconName: string, size: number = 18, className: string = ''): VNode => {
  const IconComponent = (Icons as Record<string, any>)[iconName] || Icons.HelpCircle
  return h(IconComponent, { size, class: className })
}
