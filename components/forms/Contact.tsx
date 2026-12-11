import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"

import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"

import { Textarea } from "../ui/textarea";

import { Field, FieldDescription, FieldGroup } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { contactType } from "@/lib/type";
import { Send } from "lucide-react";

export default function Contact({ trigger, ...props }: contactType & { trigger?: React.ReactNode }) {

    return (
        <Dialog>
            <form>
                <DialogTrigger type="button" asChild>
                    {trigger ?? <Button variant={'outline'}>Contact</Button>}
                </DialogTrigger>
                <DialogContent className="sm:max-w-sm">
                    <DialogHeader className="text-center">
                        <DialogTitle className="text-primary">Let's Talk!</DialogTitle>
                        <DialogDescription>Tell me a bit about your project. I’ll get back to you within 24–48 hours.</DialogDescription>
                    </DialogHeader>
                    <FieldGroup>
                        <Field>
                            <Input className="caret-primary" id="name" name="name" placeholder="What's your name?" />
                        </Field>
                        <Field>
                            <Input className="caret-primary" id="email" name="email" placeholder="name@example.com" />
                        </Field>
                        <div className="flex gap-4 w-full md:flex-row flex-col">
                            <Field>
                                <SelectField placeholder="Select inquiry type" options={props.type}/>
                            </Field>
                            <Field>
                                <Input className="caret-primary" id="phone" name="phone" placeholder="+211 920333207" />
                            </Field>
                        </div>
                        <Field>
                            <Textarea className="caret-primary" name="description" placeholder={props.description} />
                        </Field>
                        <Field>
                            <SelectField placeholder="Select project budget range" options={props.budget} />
                            <FieldDescription className="italic text-sm">Projects typically start from $300</FieldDescription>
                        </Field>
                        <Field>
                            <SelectField placeholder="Select project timeline" options={props.timeline} />
                        </Field>
                        <Field>
                            <Input id="referenceLink" className="caret-primary" name="referenceLink" placeholder={props.referenceLink} />
                            <FieldDescription className="italic text-sm">Reference link to similar project ideas</FieldDescription>
                        </Field>
                    </FieldGroup>
                    <DialogFooter>
                        <Button type="submit" variant={"default"} className="w-full">Discuss My Project</Button>
                    </DialogFooter>
                </DialogContent>
            </form>
        </Dialog>
    );
}

export function SelectField({
    placeholder,
    options
}:{
    placeholder?: string,
    options: string[]
}){
    return(
        <Select>
            <SelectTrigger>
                <SelectValue placeholder={placeholder} />
            </SelectTrigger>
            <SelectContent>
                {
                    options.map((item) => (
                            <SelectGroup key={item}>
                                <SelectItem value={item}>{item}</SelectItem>
                            </SelectGroup>
                    ))
                }
            </SelectContent>
        </Select>
    )
}