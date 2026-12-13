import { useEffect, useState, type ReactNode } from "react";
import { Button, Combobox, Group, ScrollArea, Text, useCombobox } from "@mantine/core";
import { Check, ChevronDown, Search } from "lucide-react";

type SessionOption = { value: string; label: string; disabled?: boolean };

export function SessionOptionMenu({ label, emptyLabel, icon, options, value, onChange, disabled = false, searchable = false }: {
 label: string;
 emptyLabel: string;
 icon: ReactNode;
 options: readonly SessionOption[];
 value: string | null;
 onChange?: (value: string) => void;
 disabled?: boolean;
 searchable?: boolean;
}) {
 const [search, setSearch] = useState("");
 const store = useCombobox({
  onDropdownOpen: () => {
   if (searchable) store.focusSearchInput();
   store.updateSelectedOptionIndex("active");
  },
  onDropdownClose: source => {
   store.resetSelectedOption();
   setSearch("");
   if (source === "keyboard") store.focusTarget();
  },
 });
 const shown = options.find(option => option.value === value)?.label ?? emptyLabel;
 const filter = search.trim().toLocaleLowerCase();
 const visible = options.filter(option => option.label.toLocaleLowerCase().includes(filter));
 // What is typed decides what is listed AND what is highlighted: the first match is the highlighted one as soon as the list is filtered, so Enter, like a click on the top row, picks the project that was typed for
 // and never the row that was first before the filter applied.
 useEffect(() => { if (searchable && filter !== "") store.selectFirstOption(); }, [searchable, filter, store]);
 const pick = (value: string) => { onChange?.(value); store.closeDropdown(); store.focusTarget(); };

 return <Combobox store={store} position="bottom-start" offset={5} withinPortal={false}
  radius="md" shadow="md" width={searchable ? "min(340px, calc(100vw - 40px))" : "min(220px, calc(100vw - 40px))"}
  transitionProps={{ duration: 0 }} onOptionSubmit={pick}>
  <Combobox.Target targetType="button" withExpandedAttribute>
   <Button type="button" variant="subtle" color="gray" c="var(--rv-text-muted)" size="compact-sm" fw={500} mih={30} maw="100%"
    aria-label={label + ": " + shown} leftSection={icon} rightSection={<ChevronDown size={12} aria-hidden="true" />}
    onClick={() => store.toggleDropdown("mouse")} disabled={disabled}>
    <Text component="span" size="sm" truncate>{shown}</Text>
   </Button>
  </Combobox.Target>
  <Combobox.Dropdown>
   {searchable && <Combobox.Search aria-label="Search projects" placeholder="Search projects" value={search}
    leftSection={<Search size={15} aria-hidden="true" />} onChange={event => {
     setSearch(event.currentTarget.value);
     store.updateSelectedOptionIndex();
    }} onKeyDown={event => {
     // Enter picks the highlighted match (the first one when nothing was moved to); with no match it does nothing.
     if (event.key !== "Enter") return;
     event.preventDefault();
     if (filter === "") return;
     // The combobox's index counts every listed row, disabled ones too.
     const highlighted = visible[store.getSelectedOptionIndex()];
     const chosen = highlighted !== undefined && !(highlighted.disabled ?? false) ? highlighted : visible.find(option => !(option.disabled ?? false));
     // Picked here, once: the combobox's own Enter (it clicks the highlighted row after this handler) then finds nothing highlighted.
     store.resetSelectedOption();
     if (chosen !== undefined) pick(chosen.value);
    }} />}
   <ScrollArea.Autosize mah={244} scrollbars="y" type="auto">
    <Combobox.Options aria-label={label}>
     {visible.map(option => <Combobox.Option key={option.value} value={option.value} disabled={option.disabled ?? false}
      active={option.value === value} aria-selected={option.value === value}>
      <Group justify="space-between" gap="xs" wrap="nowrap">
       {option.label}
       {option.value === value && <Check size={15} aria-hidden="true" />}
      </Group>
     </Combobox.Option>)}
     {visible.length === 0 && <Combobox.Option value="" disabled>No matching projects</Combobox.Option>}
    </Combobox.Options>
   </ScrollArea.Autosize>
  </Combobox.Dropdown>
 </Combobox>;
}
